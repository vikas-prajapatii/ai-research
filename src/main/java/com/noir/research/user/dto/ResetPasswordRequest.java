package com.noir.research.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ResetPasswordRequest(
        @NotBlank
        String token,
        @NotBlank
        @Size(min = 10, max = 72, message = "Password must be between 10 and 72 characters")
        String newPassword
) {
}
