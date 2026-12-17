package com.noir.research.user;

import com.noir.research.common.ApiException;
import com.noir.research.common.ErrorCode;
import com.noir.research.config.GoogleProperties;
import com.noir.research.config.MailProperties;
import com.noir.research.security.GoogleIdTokenClaims;
import com.noir.research.security.GoogleIdTokenVerifierImpl;
import com.noir.research.security.GoogleTokenVerifier;
import com.noir.research.security.JwtService;
import com.noir.research.user.dto.AuthResponse;
import com.noir.research.user.dto.ChangePasswordRequest;
import com.noir.research.user.dto.GoogleAuthRequest;
import com.noir.research.user.dto.LoginRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class GoogleAuthUnitTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private EmailOtpRepository emailOtpRepository;
    @Mock
    private PasswordResetTokenRepository passwordResetTokenRepository;
    @Mock
    private EmailService emailService;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private JwtService jwtService;
    @Mock
    private GoogleTokenVerifier googleTokenVerifier;

    private AuthService authService;

    @BeforeEach
    void setUp() {
        authService = new AuthService(
                userRepository,
                emailOtpRepository,
                passwordResetTokenRepository,
                emailService,
                new MailProperties("no-reply@noir.local", "http://localhost:5173"),
                passwordEncoder,
                jwtService,
                googleTokenVerifier
        );
    }

    @Test
    void googleSignupCreatesNewGoogleUserAndIssuesJwt() {
        when(googleTokenVerifier.verify("id-token"))
                .thenReturn(new GoogleIdTokenClaims("sub-123", "alice@gmail.com", "Alice", true));
        when(userRepository.findByGoogleId("sub-123")).thenReturn(Optional.empty());
        when(userRepository.findByEmail("alice@gmail.com")).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(jwtService.generateAccessToken(any(), any(), any())).thenReturn("jwt-token");

        AuthResponse response = authService.authenticateWithGoogle(new GoogleAuthRequest("id-token"));

        assertThat(response.accessToken()).isEqualTo("jwt-token");
        assertThat(response.user().email()).isEqualTo("alice@gmail.com");
        assertThat(response.user().provider()).isEqualTo("GOOGLE");
        assertThat(response.user().emailVerified()).isTrue();
    }

    @Test
    void googleLoginLinksExistingLocalUserWithSameEmail() {
        User localUser = User.register("bob@gmail.com", "hashed", "Bob");
        when(googleTokenVerifier.verify("id-token"))
                .thenReturn(new GoogleIdTokenClaims("sub-456", "bob@gmail.com", "Bob", true));
        when(userRepository.findByGoogleId("sub-456")).thenReturn(Optional.empty());
        when(userRepository.findByEmail("bob@gmail.com")).thenReturn(Optional.of(localUser));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(jwtService.generateAccessToken(any(), any(), any())).thenReturn("jwt-token");

        AuthResponse response = authService.authenticateWithGoogle(new GoogleAuthRequest("id-token"));

        assertThat(localUser.getGoogleId()).isEqualTo("sub-456");
        assertThat(localUser.isEmailVerified()).isTrue();
        assertThat(response.user().emailVerified()).isTrue();
        verify(userRepository).save(localUser);
    }

    @Test
    void googleLoginRejectsSuspendedUserAndUnverifiedEmail() {
        User suspended = User.registerWithGoogle("banned@gmail.com", "Banned", "sub-999");
        suspended.setStatus(UserStatus.SUSPEND);

        when(googleTokenVerifier.verify("tok-1"))
                .thenReturn(new GoogleIdTokenClaims("sub-999", "banned@gmail.com", "Banned", true));
        when(userRepository.findByGoogleId("sub-999")).thenReturn(Optional.of(suspended));

        assertThatThrownBy(() -> authService.authenticateWithGoogle(new GoogleAuthRequest("tok-1")))
                .isInstanceOf(ApiException.class)
                .extracting("code").isEqualTo(ErrorCode.FORBIDDEN);

        when(googleTokenVerifier.verify("tok-2"))
                .thenReturn(new GoogleIdTokenClaims("sub-000", "unverified@gmail.com", "Unverified", false));

        assertThatThrownBy(() -> authService.authenticateWithGoogle(new GoogleAuthRequest("tok-2")))
                .isInstanceOf(ApiException.class)
                .extracting("code").isEqualTo(ErrorCode.UNAUTHORIZED);
    }

    @Test
    void googleOnlyAccountRejectsPasswordLoginAndPasswordChange() {
        User googleUser = User.registerWithGoogle("g@gmail.com", "G User", "sub-g");
        when(userRepository.findByEmail("g@gmail.com")).thenReturn(Optional.of(googleUser));
        when(userRepository.findById(any(UUID.class))).thenReturn(Optional.of(googleUser));

        assertThatThrownBy(() -> authService.login(new LoginRequest("g@gmail.com", "pass1234")))
                .isInstanceOf(BadCredentialsException.class);

        assertThatThrownBy(() -> authService.changePassword(
                UUID.randomUUID(), new ChangePasswordRequest("old", "newPass123")))
                .isInstanceOf(ApiException.class)
                .extracting("code").isEqualTo(ErrorCode.VALIDATION_FAILED);
    }

    @Test
    void verifierFailsFastWhenGoogleClientIdNotConfigured() {
        GoogleIdTokenVerifierImpl verifier = new GoogleIdTokenVerifierImpl(new GoogleProperties(""));
        assertThatThrownBy(() -> verifier.verify("any-token"))
                .isInstanceOf(ApiException.class)
                .extracting("code").isEqualTo(ErrorCode.INTERNAL);
    }
}
