package com.noir.research.user;

import com.noir.research.common.ApiException;
import com.noir.research.common.ErrorCode;
import com.noir.research.config.MailProperties;
import com.noir.research.security.GoogleIdTokenClaims;
import com.noir.research.security.GoogleTokenVerifier;
import com.noir.research.security.JwtService;
import com.noir.research.user.dto.AuthResponse;
import com.noir.research.user.dto.ChangePasswordRequest;
import com.noir.research.user.dto.ForgotPasswordRequest;
import com.noir.research.user.dto.GoogleAuthRequest;
import com.noir.research.user.dto.LoginRequest;
import com.noir.research.user.dto.RegisterRequest;
import com.noir.research.user.dto.ResendOtpRequest;
import com.noir.research.user.dto.ResetPasswordRequest;
import com.noir.research.user.dto.UserResponse;
import com.noir.research.user.dto.VerifyEmailRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthService {
    private static final Duration OTP_TTL = Duration.ofMinutes(10);
    private static final Duration RESET_TOKEN_TTL = Duration.ofMinutes(15);
    private static final int MAX_OTP_ATTEMPTS = 5;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final EmailOtpRepository emailOtpRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final EmailService emailService;
    private final MailProperties mailProperties;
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
        createAndSendOtp(user);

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

    @Transactional(noRollbackFor = ApiException.class)
    public AuthResponse verifyEmail(VerifyEmailRequest request) {
        String email = request.email().trim().toLowerCase();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ApiException(ErrorCode.TOKEN_INVALID, "Invalid verification request"));

        if (user.isEmailVerified()) {
            return issueAccessToken(user);
        }

        Instant now = Instant.now();
        EmailOtp otp = emailOtpRepository.findTopByEmailAndUsedAtIsNullOrderByCreatedAtDesc(email)
                .orElseThrow(() -> new ApiException(ErrorCode.TOKEN_INVALID,
                        "No active verification code found. Please request a new one."));

        if (otp.isExpired(now)) {
            otp.setUsedAt(now);
            emailOtpRepository.save(otp);
            throw new ApiException(ErrorCode.TOKEN_EXPIRED,
                    "Verification code has expired. Please request a new one.");
        }

        if (otp.getAttempts() >= MAX_OTP_ATTEMPTS) {
            otp.setUsedAt(now);
            emailOtpRepository.save(otp);
            throw new ApiException(ErrorCode.VALIDATION_FAILED,
                    "Too many invalid attempts. Please request a new verification code.");
        }

        byte[] expectedHash = otp.getOtpHash().getBytes(StandardCharsets.UTF_8);
        byte[] actualHash = sha256Hex(request.otp().trim()).getBytes(StandardCharsets.UTF_8);
        if (!MessageDigest.isEqual(expectedHash, actualHash)) {
            otp.setAttempts(otp.getAttempts() + 1);
            emailOtpRepository.save(otp);
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "Incorrect verification code");
        }

        otp.setUsedAt(now);
        emailOtpRepository.save(otp);
        user.setEmailVerified(true);
        user = userRepository.save(user);

        return issueAccessToken(user);
    }

    @Transactional
    public void resendVerificationOtp(ResendOtpRequest request) {
        String email = request.email().trim().toLowerCase();
        userRepository.findByEmail(email)
                .filter(u -> u.getStatus() != UserStatus.SUSPEND && !u.isEmailVerified())
                .ifPresent(this::createAndSendOtp);
    }

    @Transactional
    public void forgotPassword(ForgotPasswordRequest request) {
        String email = request.email().trim().toLowerCase();
        userRepository.findByEmail(email)
                .filter(u -> u.getStatus() != UserStatus.SUSPEND)
                .ifPresent(user -> {
                    Instant now = Instant.now();
                    passwordResetTokenRepository.invalidateActiveByUserId(user.getId(), now);

                    byte[] bytes = new byte[32];
                    SECURE_RANDOM.nextBytes(bytes);
                    String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
                    passwordResetTokenRepository.save(
                            PasswordResetToken.create(user.getId(), sha256Hex(rawToken), now.plus(RESET_TOKEN_TTL))
                    );

                    String baseUrl = mailProperties.frontendBaseUrl().replaceAll("/+$", "");
                    String resetLink = baseUrl + "/reset-password?token=" + rawToken;
                    emailService.sendPasswordResetLink(user.getEmail(), user.getFullName(), resetLink);
                });
    }

    @Transactional(noRollbackFor = ApiException.class)
    public void resetPassword(ResetPasswordRequest request) {
        Instant now = Instant.now();
        PasswordResetToken resetToken = passwordResetTokenRepository
                .findByTokenHashAndUsedAtIsNull(sha256Hex(request.token().trim()))
                .orElseThrow(() -> new ApiException(ErrorCode.TOKEN_INVALID,
                        "Invalid or expired password reset link"));

        if (resetToken.isExpired(now)) {
            resetToken.setUsedAt(now);
            passwordResetTokenRepository.save(resetToken);
            throw new ApiException(ErrorCode.TOKEN_EXPIRED,
                    "Password reset link has expired. Please request a new one.");
        }

        if (CommonPassword.LIST.contains(request.newPassword().toLowerCase())) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED,
                    "That password is too common — choose another");
        }

        User user = userRepository.findById(resetToken.getUserId())
                .orElseThrow(() -> ApiException.notFound("User"));
        if (user.getStatus() == UserStatus.SUSPEND) {
            throw new ApiException(ErrorCode.FORBIDDEN, "This account has been suspended");
        }

        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        user.setEmailVerified(true);
        userRepository.save(user);

        resetToken.setUsedAt(now);
        passwordResetTokenRepository.save(resetToken);
    }

    private void createAndSendOtp(User user) {
        Instant now = Instant.now();
        emailOtpRepository.invalidateActiveByEmail(user.getEmail(), now);
        String otp = "%06d".formatted(SECURE_RANDOM.nextInt(1_000_000));
        emailOtpRepository.save(
                EmailOtp.create(user.getId(), user.getEmail(), sha256Hex(otp), now.plus(OTP_TTL))
        );
        emailService.sendVerificationOtp(user.getEmail(), user.getFullName(), otp);
    }

    private static String sha256Hex(String value) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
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
