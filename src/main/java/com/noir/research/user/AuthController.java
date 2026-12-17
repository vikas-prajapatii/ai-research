package com.noir.research.user;

import com.noir.research.common.ApiResponse;
import com.noir.research.security.CurrentUser;
import com.noir.research.user.dto.AuthMessageResponse;
import com.noir.research.user.dto.AuthResponse;
import com.noir.research.user.dto.ChangePasswordRequest;
import com.noir.research.user.dto.ForgotPasswordRequest;
import com.noir.research.user.dto.GoogleAuthRequest;
import com.noir.research.user.dto.LoginRequest;
import com.noir.research.user.dto.RegisterRequest;
import com.noir.research.user.dto.ResendOtpRequest;
import com.noir.research.user.dto.ResetPasswordRequest;
import com.noir.research.user.dto.VerifyEmailRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {
    private final AuthService authService;
    @PostMapping("/register")
    public ResponseEntity<ApiResponse<AuthResponse>> register(
            @Valid @RequestBody RegisterRequest request
            ){
        AuthResponse authResponse = authService.register(request);
        return ResponseEntity.ok(ApiResponse.ok(authResponse));
    }
    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(authService.login(request)));
    }
    @PostMapping("/google")
    public ResponseEntity<ApiResponse<AuthResponse>> googleAuth(@Valid @RequestBody GoogleAuthRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(authService.authenticateWithGoogle(request)));
    }
    @PostMapping("/change-password")
    public ApiResponse<Void> changePassword(@CurrentUser UUID userId,
                                            @Valid @RequestBody ChangePasswordRequest request) {
        authService.changePassword(userId, request);
        return ApiResponse.ok(null);
    }

    @PostMapping("/verify-email")
    public ResponseEntity<ApiResponse<AuthResponse>> verifyEmail(@Valid @RequestBody VerifyEmailRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(authService.verifyEmail(request)));
    }

    @PostMapping("/resend-otp")
    public ResponseEntity<ApiResponse<AuthMessageResponse>> resendOtp(@Valid @RequestBody ResendOtpRequest request) {
        authService.resendVerificationOtp(request);
        return ResponseEntity.ok(ApiResponse.ok(
                new AuthMessageResponse("If your email requires verification, a new code has been sent.")));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<ApiResponse<AuthMessageResponse>> forgotPassword(
            @Valid @RequestBody ForgotPasswordRequest request) {
        authService.forgotPassword(request);
        return ResponseEntity.ok(ApiResponse.ok(
                new AuthMessageResponse("If an account with that email exists, a password reset link has been sent.")));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<ApiResponse<AuthMessageResponse>> resetPassword(
            @Valid @RequestBody ResetPasswordRequest request) {
        authService.resetPassword(request);
        return ResponseEntity.ok(ApiResponse.ok(
                new AuthMessageResponse("Your password has been reset. You can now log in.")));
    }
}
