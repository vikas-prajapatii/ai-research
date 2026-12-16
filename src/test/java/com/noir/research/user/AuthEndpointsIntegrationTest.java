package com.noir.research.user;

import com.noir.research.common.ApiException;
import com.noir.research.common.ErrorCode;
import com.noir.research.security.GoogleIdTokenClaims;
import com.noir.research.security.GoogleTokenVerifier;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@Transactional
class AuthEndpointsIntegrationTest {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private GoogleTokenVerifier googleTokenVerifier;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context)
                .apply(SecurityMockMvcConfigurers.springSecurity())
                .build();
    }

    private String uniqueEmail() {
        return "test-" + UUID.randomUUID() + "@example.com";
    }

    @Test
    void registerLoginMeAndChangePasswordFlowSucceeds() throws Exception {
        String email = uniqueEmail();
        String initialPassword = "StrongPass1!";
        String newPassword = "NewPass22!";
        String ip = "10.0.0." + Math.abs(UUID.randomUUID().hashCode() % 200 + 1);

        // 1. Register
        MvcResult registerResult = mockMvc.perform(post("/api/v1/auth/register")
                        .header("X-Forwarded-For", ip)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "%s",
                                  "password": "%s",
                                  "fullName": "Test User"
                                }
                                """.formatted(email, initialPassword)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.data.user.email").value(email))
                .andExpect(jsonPath("$.data.user.fullName").value("Test User"))
                .andReturn();

        JsonNode regJson = objectMapper.readTree(registerResult.getResponse().getContentAsString());
        String token = regJson.get("data").get("accessToken").asText();
        assertThat(token).isNotBlank();

        // 2. Unauthenticated /me returns 401
        mockMvc.perform(get("/api/v1/users/me")
                        .header("X-Forwarded-For", ip))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("UNAUTHORIZED"));

        // 3. Authenticated /me returns user and workspaceCount
        mockMvc.perform(get("/api/v1/users/me")
                        .header("X-Forwarded-For", ip)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.user.email").value(email))
                .andExpect(jsonPath("$.data.workspaceCount").value(0));

        // 4. Login with registered credentials
        MvcResult loginResult = mockMvc.perform(post("/api/v1/auth/login")
                        .header("X-Forwarded-For", ip)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "%s",
                                  "password": "%s"
                                }
                                """.formatted(email, initialPassword)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.accessToken").isNotEmpty())
                .andReturn();

        String loginToken = objectMapper.readTree(loginResult.getResponse().getContentAsString())
                .get("data").get("accessToken").asText();

        // 5. Unauthenticated /change-password returns 401
        mockMvc.perform(post("/api/v1/auth/change-password")
                        .header("X-Forwarded-For", ip)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "currentPassword": "%s",
                                  "newPassword": "%s"
                                }
                                """.formatted(initialPassword, newPassword)))
                .andExpect(status().isUnauthorized());

        // 6. Authenticated /change-password succeeds
        mockMvc.perform(post("/api/v1/auth/change-password")
                        .header("X-Forwarded-For", ip)
                        .header("Authorization", "Bearer " + loginToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "currentPassword": "%s",
                                  "newPassword": "%s"
                                }
                                """.formatted(initialPassword, newPassword)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        // 7. Login with new password succeeds
        mockMvc.perform(post("/api/v1/auth/login")
                        .header("X-Forwarded-For", ip)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "%s",
                                  "password": "%s"
                                }
                                """.formatted(email, newPassword)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.accessToken").isNotEmpty());
    }

    @Test
    void errorCasesReturnProperApiErrors() throws Exception {
        String email = uniqueEmail();
        String ip = "10.0.1." + Math.abs(UUID.randomUUID().hashCode() % 200 + 1);

        // Register once
        mockMvc.perform(post("/api/v1/auth/register")
                        .header("X-Forwarded-For", ip)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "%s",
                                  "password": "StrongPass1!",
                                  "fullName": "Error Test"
                                }
                                """.formatted(email)))
                .andExpect(status().isOk());

        // Duplicate email -> 409 ALREADY_EXISTS
        mockMvc.perform(post("/api/v1/auth/register")
                        .header("X-Forwarded-For", ip)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "%s",
                                  "password": "StrongPass1!",
                                  "fullName": "Error Test"
                                }
                                """.formatted(email)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("ALREADY_EXISTS"));

        // Invalid login credentials -> 401 INVALID_CREDENTIALS
        mockMvc.perform(post("/api/v1/auth/login")
                        .header("X-Forwarded-For", ip)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "%s",
                                  "password": "WrongPass1!"
                                }
                                """.formatted(email)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("INVALID_CREDENTIALS"));

        // Common password -> 422 VALIDATION_FAILED
        mockMvc.perform(post("/api/v1/auth/register")
                        .header("X-Forwarded-For", ip)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "%s",
                                  "password": "password123",
                                  "fullName": "Common Pass"
                                }
                                """.formatted(uniqueEmail())))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("VALIDATION_FAILED"));

        // Invalid DTO validation -> 422 VALIDATION_FAILED
        mockMvc.perform(post("/api/v1/auth/register")
                        .header("X-Forwarded-For", "10.0.2.10")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "not-an-email",
                                  "password": "short",
                                  "fullName": ""
                                }
                                """))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("VALIDATION_FAILED"));

        // Register rate limit (4th request from same IP in 1 hour -> 429 RATE_LIMITED)
        mockMvc.perform(post("/api/v1/auth/register")
                        .header("X-Forwarded-For", ip)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "%s",
                                  "password": "StrongPass1!",
                                  "fullName": "Rate Limit Hit"
                                }
                                """.formatted(uniqueEmail())))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("RATE_LIMITED"));
    }

    @Test
    void googleSignupLoginAndAccountLinkingFlowSucceeds() throws Exception {
        String email = uniqueEmail();
        String googleId = "google-sub-" + UUID.randomUUID();
        String ip = "10.0.3." + Math.abs(UUID.randomUUID().hashCode() % 200 + 1);

        when(googleTokenVerifier.verify("valid-google-token"))
                .thenReturn(new GoogleIdTokenClaims(googleId, email, "Google User", true));

        // 1. First-time Google signup creates account and returns JWT
        MvcResult signupResult = mockMvc.perform(post("/api/v1/auth/google")
                        .header("X-Forwarded-For", ip)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "idToken": "valid-google-token"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.data.user.email").value(email))
                .andExpect(jsonPath("$.data.user.fullName").value("Google User"))
                .andExpect(jsonPath("$.data.user.provider").value("GOOGLE"))
                .andExpect(jsonPath("$.data.user.emailVerified").value(true))
                .andReturn();

        String googleJwt = objectMapper.readTree(signupResult.getResponse().getContentAsString())
                .get("data").get("accessToken").asText();

        // 2. Google-issued JWT works on protected /me endpoint
        mockMvc.perform(get("/api/v1/users/me")
                        .header("X-Forwarded-For", ip)
                        .header("Authorization", "Bearer " + googleJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.user.email").value(email))
                .andExpect(jsonPath("$.data.user.provider").value("GOOGLE"));

        // 3. Subsequent Google login reuses the same account
        mockMvc.perform(post("/api/v1/auth/google")
                        .header("X-Forwarded-For", ip)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "idToken": "valid-google-token"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.user.email").value(email));

        // 4. Google-only account cannot log in with password or change password
        mockMvc.perform(post("/api/v1/auth/login")
                        .header("X-Forwarded-For", ip)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "%s",
                                  "password": "AnyPassword1!"
                                }
                                """.formatted(email)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.code").value("INVALID_CREDENTIALS"));

        mockMvc.perform(post("/api/v1/auth/change-password")
                        .header("X-Forwarded-For", ip)
                        .header("Authorization", "Bearer " + googleJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "currentPassword": "OldPassword1!",
                                  "newPassword": "NewPassword1!"
                                }
                                """))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.error.code").value("VALIDATION_FAILED"));

        // 5. Unverified Google email and invalid Google token are rejected
        when(googleTokenVerifier.verify("unverified-token"))
                .thenReturn(new GoogleIdTokenClaims("sub-unverified", uniqueEmail(), "Unverified", false));
        mockMvc.perform(post("/api/v1/auth/google")
                        .header("X-Forwarded-For", ip)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "idToken": "unverified-token"
                                }
                                """))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.code").value("UNAUTHORIZED"));

        when(googleTokenVerifier.verify("bad-token"))
                .thenThrow(new ApiException(ErrorCode.TOKEN_INVALID, "Invalid or expired Google ID token"));
        mockMvc.perform(post("/api/v1/auth/google")
                        .header("X-Forwarded-For", ip)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "idToken": "bad-token"
                                }
                                """))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.code").value("TOKEN_INVALID"));

        // 6. Existing LOCAL user signing in with Google gets googleId linked
        String localEmail = uniqueEmail();
        mockMvc.perform(post("/api/v1/auth/register")
                        .header("X-Forwarded-For", "10.0.4.1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "%s",
                                  "password": "StrongPass1!",
                                  "fullName": "Local User"
                                }
                                """.formatted(localEmail)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.user.emailVerified").value(false));

        when(googleTokenVerifier.verify("link-token"))
                .thenReturn(new GoogleIdTokenClaims("google-link-" + UUID.randomUUID(), localEmail, "Local User", true));

        mockMvc.perform(post("/api/v1/auth/google")
                        .header("X-Forwarded-For", ip)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "idToken": "link-token"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.user.email").value(localEmail))
                .andExpect(jsonPath("$.data.user.emailVerified").value(true));
    }
}
