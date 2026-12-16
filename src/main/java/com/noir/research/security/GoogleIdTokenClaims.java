package com.noir.research.security;

public record GoogleIdTokenClaims(
        String googleId,
        String email,
        String fullName,
        boolean emailVerified
) {
}
