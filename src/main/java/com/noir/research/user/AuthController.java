package com.noir.research.user;

import com.noir.research.common.ApiResponse;
import com.noir.research.security.CurrentUser;
import com.noir.research.user.dto.AuthResponse;
import com.noir.research.user.dto.ChangePasswordRequest;
import com.noir.research.user.dto.LoginRequest;
import com.noir.research.user.dto.MeResponse;
import com.noir.research.user.dto.RegisterRequest;
import com.noir.research.user.dto.UserResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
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
    private final UserService userService;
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

    @GetMapping("/me")
    public ApiResponse<MeResponse> me(
            @CurrentUser UUID userId) {
        User user = userService.getById(userId);
        long workspaceCount = userService.workspaceCount(userId);
        return ApiResponse.ok(new MeResponse(UserResponse.from(user), workspaceCount));
    }
    @PostMapping("/change-password")
    public ApiResponse<Void> changePassword(@CurrentUser UUID userId,
                                            @Valid @RequestBody ChangePasswordRequest request) {
        authService.changePassword(userId, request);
        return ApiResponse.ok(null);
    }
}
