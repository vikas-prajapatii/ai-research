package com.noir.research.user;

import com.noir.research.common.ApiException;
import com.noir.research.common.ErrorCode;
import com.noir.research.config.JwtProperties;
import com.noir.research.config.MailProperties;
import com.noir.research.security.GoogleTokenVerifier;
import com.noir.research.security.JwtService;
import com.noir.research.user.dto.ForgotPasswordRequest;
import com.noir.research.user.dto.RegisterRequest;
import com.noir.research.user.dto.ResetPasswordRequest;
import com.noir.research.user.dto.VerifyEmailRequest;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class OtpAndPasswordResetUnitTest {

    private UserRepository userRepository;
    private EmailOtpRepository emailOtpRepository;
    private PasswordResetTokenRepository passwordResetTokenRepository;
    private EmailService emailService;
    private PasswordEncoder passwordEncoder;
    private AuthService authService;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        emailOtpRepository = mock(EmailOtpRepository.class);
        passwordResetTokenRepository = mock(PasswordResetTokenRepository.class);
        emailService = mock(EmailService.class);
        passwordEncoder = new BCryptPasswordEncoder(4);

        String secret = Base64.getEncoder().encodeToString(
                "this-is-a-very-secure-test-jwt-secret-key-256-bits".getBytes());
        JwtService jwtService = new JwtService(new JwtProperties(secret, Duration.ofMinutes(15)));

        authService = new AuthService(
                userRepository,
                emailOtpRepository,
                passwordResetTokenRepository,
                emailService,
                new MailProperties("no-reply@noir.local", "http://localhost:5173"),
                passwordEncoder,
                jwtService,
                mock(GoogleTokenVerifier.class)
        );
    }

    @Test
    void registerSendsOtpAndVerifyEmailMarksUserVerified() {
        when(userRepository.existsByEmail("alice@example.com")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            if (u.getId() == null) ReflectionTestUtils.setField(u, "id", UUID.randomUUID());
            return u;
        });

        authService.register(new RegisterRequest("alice@example.com", "StrongPass1!", "Alice"));

        ArgumentCaptor<String> otpCaptor = ArgumentCaptor.forClass(String.class);
        verify(emailService).sendVerificationOtp(eq("alice@example.com"), eq("Alice"), otpCaptor.capture());
        String sentOtp = otpCaptor.getValue();
        assertThat(sentOtp).matches("\\d{6}");

        ArgumentCaptor<EmailOtp> savedOtpCaptor = ArgumentCaptor.forClass(EmailOtp.class);
        verify(emailOtpRepository).save(savedOtpCaptor.capture());
        EmailOtp storedOtp = savedOtpCaptor.getValue();

        User unverifiedUser = User.register("alice@example.com", "hash", "Alice");
        ReflectionTestUtils.setField(unverifiedUser, "id", storedOtp.getUserId());
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(unverifiedUser));
        when(emailOtpRepository.findTopByEmailAndUsedAtIsNullOrderByCreatedAtDesc("alice@example.com"))
                .thenReturn(Optional.of(storedOtp));

        // Wrong OTP increments attempts
        assertThatThrownBy(() -> authService.verifyEmail(new VerifyEmailRequest("alice@example.com", "000000".equals(sentOtp) ? "111111" : "000000")))
                .isInstanceOf(ApiException.class)
                .extracting("code").isEqualTo(ErrorCode.VALIDATION_FAILED);
        assertThat(storedOtp.getAttempts()).isEqualTo(1);

        // Correct OTP verifies user and marks OTP used
        var response = authService.verifyEmail(new VerifyEmailRequest("alice@example.com", sentOtp));
        assertThat(response.user().emailVerified()).isTrue();
        assertThat(storedOtp.isUsed()).isTrue();
    }

    @Test
    void forgotAndResetPasswordUpdatesPasswordUsingSingleUseLinkToken() throws Exception {
        UUID userId = UUID.randomUUID();
        User user = User.register("bob@example.com", passwordEncoder.encode("OldPassword1!"), "Bob");
        ReflectionTestUtils.setField(user, "id", userId);

        when(userRepository.findByEmail("bob@example.com")).thenReturn(Optional.of(user));
        authService.forgotPassword(new ForgotPasswordRequest("bob@example.com"));

        ArgumentCaptor<String> linkCaptor = ArgumentCaptor.forClass(String.class);
        verify(emailService).sendPasswordResetLink(eq("bob@example.com"), eq("Bob"), linkCaptor.capture());
        String link = linkCaptor.getValue();
        assertThat(link).startsWith("http://localhost:5173/reset-password?token=");
        String rawToken = link.substring(link.indexOf("token=") + 6);

        String hash = HexFormat.of().formatHex(
                MessageDigest.getInstance("SHA-256").digest(rawToken.getBytes(StandardCharsets.UTF_8)));
        PasswordResetToken stored = PasswordResetToken.create(userId, hash, Instant.now().plusSeconds(600));

        when(passwordResetTokenRepository.findByTokenHashAndUsedAtIsNull(hash)).thenReturn(Optional.of(stored));
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        authService.resetPassword(new ResetPasswordRequest(rawToken, "BrandNewPass9!"));

        assertThat(passwordEncoder.matches("BrandNewPass9!", user.getPasswordHash())).isTrue();
        assertThat(user.isEmailVerified()).isTrue();
        assertThat(stored.isUsed()).isTrue();
    }

    @Test
    @SuppressWarnings("unchecked")
    void emailServiceFormatsHtmlVerificationAndResetEmails() {
        JavaMailSender mailSender = mock(JavaMailSender.class);
        when(mailSender.createMimeMessage()).thenAnswer(inv -> new MimeMessage((Session) null));
        ObjectProvider<JavaMailSender> provider = mock(ObjectProvider.class);
        when(provider.getIfAvailable()).thenReturn(mailSender);

        EmailService realEmailService = new EmailService(
                provider,
                new MailProperties("vikas@example.com", "http://localhost:5173")
        );
        ReflectionTestUtils.setField(realEmailService, "mailHost", "smtp.gmail.com");

        realEmailService.sendVerificationOtp("priya@example.com", "Priya <Test>", "482913");
        realEmailService.sendPasswordResetLink("priya@example.com", "Priya", "http://localhost:5173/reset-password?token=abc");

        verify(mailSender, org.mockito.Mockito.times(2)).send(any(MimeMessage.class));
    }
}
