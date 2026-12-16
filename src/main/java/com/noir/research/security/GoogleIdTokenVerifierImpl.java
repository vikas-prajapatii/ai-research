package com.noir.research.security;

import com.noir.research.common.ApiException;
import com.noir.research.common.ErrorCode;
import com.noir.research.config.GoogleProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.JwtTimestampValidator;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class GoogleIdTokenVerifierImpl implements GoogleTokenVerifier {

    private static final String GOOGLE_JWKS_URI = "https://www.googleapis.com/oauth2/v3/certs";
    private static final Set<String> VALID_ISSUERS = Set.of(
            "https://accounts.google.com",
            "accounts.google.com"
    );

    private final GoogleProperties googleProperties;
    private volatile JwtDecoder jwtDecoder;

    @Override
    public GoogleIdTokenClaims verify(String idToken) {
        String clientId = googleProperties.clientId();
        if (clientId == null || clientId.isBlank()) {
            throw new ApiException(ErrorCode.INTERNAL, "Google sign-in is not configured");
        }

        Jwt jwt;
        try {
            jwt = decoder(clientId).decode(idToken);
        } catch (JwtException ex) {
            throw new ApiException(ErrorCode.TOKEN_INVALID, "Invalid or expired Google ID token");
        }

        String subject = jwt.getSubject();
        String email = jwt.getClaimAsString("email");
        Boolean emailVerified = jwt.getClaimAsBoolean("email_verified");
        if (subject == null || subject.isBlank() || email == null || email.isBlank()) {
            throw new ApiException(ErrorCode.TOKEN_INVALID, "Google ID token is missing required claims");
        }

        String normalizedEmail = email.trim().toLowerCase();
        String name = jwt.getClaimAsString("name");
        String fullName = (name != null && !name.isBlank())
                ? name.trim()
                : normalizedEmail.substring(0, normalizedEmail.indexOf('@'));
        if (fullName.length() > 120) {
            fullName = fullName.substring(0, 120);
        }

        return new GoogleIdTokenClaims(
                subject,
                normalizedEmail,
                fullName,
                Boolean.TRUE.equals(emailVerified)
        );
    }

    private JwtDecoder decoder(String clientId) {
        if (jwtDecoder == null) {
            synchronized (this) {
                if (jwtDecoder == null) {
                    NimbusJwtDecoder decoder = NimbusJwtDecoder.withJwkSetUri(GOOGLE_JWKS_URI).build();
                    OAuth2TokenValidator<Jwt> claimsValidator = jwt -> {
                        String issuer = jwt.getIssuer() != null ? jwt.getIssuer().toString() : null;
                        if (issuer == null || !VALID_ISSUERS.contains(issuer)) {
                            return OAuth2TokenValidatorResult.failure(
                                    new OAuth2Error("invalid_issuer", "Invalid Google token issuer", null));
                        }
                        List<String> audience = jwt.getAudience();
                        if (audience == null || !audience.contains(clientId)) {
                            return OAuth2TokenValidatorResult.failure(
                                    new OAuth2Error("invalid_audience", "Google token audience mismatch", null));
                        }
                        return OAuth2TokenValidatorResult.success();
                    };
                    decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
                            new JwtTimestampValidator(),
                            claimsValidator
                    ));
                    jwtDecoder = decoder;
                }
            }
        }
        return jwtDecoder;
    }
}
