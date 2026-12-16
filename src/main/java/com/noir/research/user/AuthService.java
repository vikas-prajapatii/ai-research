package com.noir.research.user;

import com.noir.research.common.ApiException;
import com.noir.research.common.ErrorCode;
import com.noir.research.security.GoogleIdTokenClaims;
import com.noir.research.security.GoogleTokenVerifier;
import com.noir.research.security.JwtService;
import com.noir.research.user.dto.AuthResponse;
import com.noir.research.user.dto.ChangePasswordRequest;
import com.noir.research.user.dto.GoogleAuthRequest;
import com.noir.research.user.dto.LoginRequest;
import com.noir.research.user.dto.RegisterRequest;
import com.noir.research.user.dto.UserResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final GoogleTokenVerifier googleTokenVerifier;

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = request.email().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw new ApiException(ErrorCode.ALREADY_EXISTS,
                    "An account with this email already exist");
        }
        if (CommonPassword.LIST.contains(
                request.password().toLowerCase())) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED,
                    "That password is too common — choose another");
        }
        User user = User.register(email,
                passwordEncoder.encode(request.password()), request.fullName().trim());
        user = userRepository.save(user);

        return issueAccessToken(user);
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        String email = request.email().trim().toLowerCase();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new BadCredentialsException("Invalid email or password"));

        if (user.getPasswordHash() == null
                || !passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new BadCredentialsException("Invalid email or password");
        }
        if (user.getStatus() == UserStatus.SUSPEND) {
            throw new ApiException(ErrorCode.FORBIDDEN, "This account has been suspended");
        }

        return issueAccessToken(user);
    }

    @Transactional
    public AuthResponse authenticateWithGoogle(GoogleAuthRequest request) {
        GoogleIdTokenClaims claims = googleTokenVerifier.verify(request.idToken());
        if (!claims.emailVerified()) {
            throw new ApiException(ErrorCode.UNAUTHORIZED, "Google account email is not verified");
        }

        User user = userRepository.findByGoogleId(claims.googleId())
                .orElseGet(() -> userRepository.findByEmail(claims.email()).orElse(null));

        if (user == null) {
            user = userRepository.save(User.registerWithGoogle(
                    claims.email(),
                    claims.fullName(),
                    claims.googleId()
            ));
        } else {
            if (user.getStatus() == UserStatus.SUSPEND) {
                throw new ApiException(ErrorCode.FORBIDDEN, "This account has been suspended");
            }
            if (user.getGoogleId() == null) {
                user.setGoogleId(claims.googleId());
                user.setEmailVerified(true);
                user = userRepository.save(user);
            }
        }

        return issueAccessToken(user);
    }

    @Transactional
    public void changePassword(UUID userId, ChangePasswordRequest request) {
        User user = userRepository.findById(userId).orElseThrow(() -> ApiException.notFound("User"));
        if (user.getPasswordHash() == null) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED,
                    "Password cannot be changed for Google-only accounts");
        }
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new BadCredentialsException("Current password is incorrect");
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
    }

    private AuthResponse issueAccessToken(User user) {
        String accessToken = jwtService.generateAccessToken(
                user.getId(),
                user.getEmail(),
                user.getRole().name()
        );
        return new AuthResponse(accessToken, UserResponse.from(user));
    }
}
