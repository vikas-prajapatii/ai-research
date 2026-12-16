package com.noir.research.security;

import com.noir.research.common.ApiException;
import com.noir.research.common.ApiResponse;
import com.noir.research.common.ErrorCode;
import com.noir.research.common.GlobalExceptionHandler;
import com.noir.research.config.CorsConfig;
import com.noir.research.config.GoogleProperties;
import com.noir.research.config.JwtProperties;
import com.noir.research.user.AuthController;
import com.noir.research.user.AuthService;
import com.noir.research.user.User;
import com.noir.research.user.UserRepository;
import com.noir.research.user.UserStatus;
import com.noir.research.user.dto.AuthResponse;
import com.noir.research.user.dto.UserResponse;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.cors.CorsConfigurationSource;
import tools.jackson.databind.ObjectMapper;

import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class SecurityLogicTest {

    @RestController
    static class TestProtectedController {
        @GetMapping("/api/v1/test/principal")
        public ApiResponse<AuthPrincipal> principal(@CurrentUser AuthPrincipal principal) {
            return ApiResponse.ok(principal);
        }

        @GetMapping("/api/v1/test/userid")
        public ApiResponse<UUID> userId(@CurrentUser UUID userId) {
            return ApiResponse.ok(userId);
        }
    }

    private JwtService jwtService;
    private JwtAuthFilter jwtAuthFilter;
    private RateLimitFilter rateLimitFilter;
    private CurrentUserArgumentResolver currentUserArgumentResolver;
    private AuthService authService;
    private ObjectMapper objectMapper;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        String secret = Base64.getEncoder().encodeToString(
                "this-is-a-very-secure-test-jwt-secret-key-256-bits".getBytes());
        jwtService = new JwtService(new JwtProperties(secret, Duration.ofMinutes(15)));
        objectMapper = new ObjectMapper();
        jwtAuthFilter = new JwtAuthFilter(jwtService);
        rateLimitFilter = new RateLimitFilter(jwtService, objectMapper);
        currentUserArgumentResolver = new CurrentUserArgumentResolver();
        authService = mock(AuthService.class);

        mockMvc = MockMvcBuilders.standaloneSetup(
                        new AuthController(authService),
                        new TestProtectedController())
                .setCustomArgumentResolvers(currentUserArgumentResolver)
                .setControllerAdvice(new GlobalExceptionHandler())
                .addFilters(rateLimitFilter, jwtAuthFilter)
                .build();
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void jwtServiceGeneratesAndParsesValidTokenAndRejectsTamperedOrExpiredTokens() {
        UUID userId = UUID.randomUUID();
        String token = jwtService.generateAccessToken(userId, "alice@example.com", "USER");

        Optional<AuthPrincipal> parsed = jwtService.parse(token);
        assertThat(parsed).isPresent();
        assertThat(parsed.get().userId()).isEqualTo(userId);
        assertThat(parsed.get().email()).isEqualTo("alice@example.com");
        assertThat(parsed.get().role()).isEqualTo("USER");

        assertThat(jwtService.parse("not.a.jwt")).isEmpty();
        assertThat(jwtService.parse(token + "tampered")).isEmpty();

        String otherSecret = Base64.getEncoder().encodeToString(
                "another-256-bit-secret-key-for-testing-jwt-123".getBytes());
        JwtService expiredJwtService = new JwtService(new JwtProperties(otherSecret, Duration.ofSeconds(-5)));
        String expiredToken = expiredJwtService.generateAccessToken(userId, "alice@example.com", "USER");
        assertThat(expiredJwtService.parse(expiredToken)).isEmpty();
    }

    @Test
    void jwtAuthFilterAndCurrentUserArgumentResolverAuthenticateAndResolveClaims() throws Exception {
        UUID userId = UUID.randomUUID();
        String token = jwtService.generateAccessToken(userId, "alice@example.com", "ADMIN");

        // Missing token -> CurrentUserArgumentResolver rejects with 401 UNAUTHORIZED
        mockMvc.perform(get("/api/v1/test/userid"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("UNAUTHORIZED"));

        SecurityContextHolder.clearContext();

        // Invalid token -> leaves context empty -> 401 UNAUTHORIZED
        mockMvc.perform(get("/api/v1/test/userid")
                        .header("Authorization", "Bearer invalid.jwt.token"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.code").value("UNAUTHORIZED"));

        SecurityContextHolder.clearContext();

        // Valid JWT -> resolves @CurrentUser UUID & AuthPrincipal
        mockMvc.perform(get("/api/v1/test/userid")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data").value(userId.toString()));

        SecurityContextHolder.clearContext();

        mockMvc.perform(get("/api/v1/test/principal")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.userId").value(userId.toString()))
                .andExpect(jsonPath("$.data.email").value("alice@example.com"))
                .andExpect(jsonPath("$.data.role").value("ADMIN"));
    }

    @Test
    void jwtAuthFilterSetsRoleAuthorityInSecurityContext() throws Exception {
        UUID userId = UUID.randomUUID();
        String token = jwtService.generateAccessToken(userId, "admin@example.com", "ADMIN");

        MockHttpServletRequest req = new MockHttpServletRequest("GET", "/api/v1/workspaces");
        req.addHeader("Authorization", "Bearer " + token);
        MockHttpServletResponse res = new MockHttpServletResponse();
        FilterChain chain = (ServletRequest r, ServletResponse s) -> {
            var auth = SecurityContextHolder.getContext().getAuthentication();
            assertThat(auth).isNotNull();
            assertThat(auth.getPrincipal()).isInstanceOf(AuthPrincipal.class);
            assertThat(auth.getAuthorities()).extracting("authority").containsExactly("ROLE_ADMIN");
        };

        jwtAuthFilter.doFilter(req, res, chain);
    }

    @Test
    void rateLimitFilterEnforcesLoginAndGoogleAuthQuotas() throws Exception {
        UserResponse user = new UserResponse(UUID.randomUUID(), "a@example.com", "A", "USER", "LOCAL", false, Instant.now());
        when(authService.login(any())).thenReturn(new AuthResponse("tok", user));
        when(authService.authenticateWithGoogle(any())).thenReturn(new AuthResponse("gtok", user));

        String loginIp = "172.16.0.99";
        for (int i = 0; i < 5; i++) {
            mockMvc.perform(post("/api/v1/auth/login")
                            .header("X-Forwarded-For", loginIp)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"email": "a@example.com", "password": "password123"}
                                    """))
                    .andExpect(status().isOk());
        }

        // 6th login in 1 minute -> 429 RATE_LIMITED
        mockMvc.perform(post("/api/v1/auth/login")
                        .header("X-Forwarded-For", loginIp)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "a@example.com", "password": "password123"}
                                """))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("RATE_LIMITED"));

        // Google auth allows 10/min, 11th -> 429 RATE_LIMITED
        String googleIp = "172.16.0.100";
        for (int i = 0; i < 10; i++) {
            mockMvc.perform(post("/api/v1/auth/google")
                            .header("X-Forwarded-For", googleIp)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"idToken": "google-id-token"}
                                    """))
                    .andExpect(status().isOk());
        }

        mockMvc.perform(post("/api/v1/auth/google")
                        .header("X-Forwarded-For", googleIp)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"idToken": "google-id-token"}
                                """))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.error.code").value("RATE_LIMITED"));
    }

    @Test
    void securityHandlersCorsAndPasswordEncoderBehaveCorrectly() throws Exception {
        RestAuthEntryPoint entryPoint = new RestAuthEntryPoint(objectMapper);
        MockHttpServletResponse unauthRes = new MockHttpServletResponse();
        entryPoint.commence(new MockHttpServletRequest(), unauthRes, new BadCredentialsException("No auth"));
        assertThat(unauthRes.getStatus()).isEqualTo(401);
        assertThat(unauthRes.getContentAsString()).contains("UNAUTHORIZED");

        RestAccessDeniedHandler deniedHandler = new RestAccessDeniedHandler(objectMapper);
        MockHttpServletResponse deniedRes = new MockHttpServletResponse();
        deniedHandler.handle(new MockHttpServletRequest(), deniedRes, new AccessDeniedException("Forbidden"));
        assertThat(deniedRes.getStatus()).isEqualTo(403);
        assertThat(deniedRes.getContentAsString()).contains("FORBIDDEN");

        CorsConfig corsConfig = new CorsConfig();
        ReflectionTestUtils.setField(corsConfig, "allowedOrigins", List.of("http://localhost:5173"));
        CorsConfigurationSource source = corsConfig.corsConfigurationSource();
        var cors = source.getCorsConfiguration(new MockHttpServletRequest("GET", "/api/v1/users/me"));
        assertThat(cors).isNotNull();
        assertThat(cors.getAllowedOrigins()).containsExactly("http://localhost:5173");

        SecurityConfig securityConfig = new SecurityConfig(
                jwtAuthFilter, rateLimitFilter, entryPoint, deniedHandler, source);
        PasswordEncoder encoder = securityConfig.passwordEncoder();
        String hash = encoder.encode("SecretPass1!");
        assertThat(encoder.matches("SecretPass1!", hash)).isTrue();
    }

    @Test
    void customUserImplementationAndGoogleVerifierHandleEdgeCases() {
        UserRepository repo = mock(UserRepository.class);
        CustomUserImplementation uds = new CustomUserImplementation(repo);

        User googleUser = User.registerWithGoogle("g@gmail.com", "Google User", "sub-1");
        googleUser.setStatus(UserStatus.SUSPEND);
        when(repo.findByEmail("g@gmail.com")).thenReturn(Optional.of(googleUser));
        when(repo.findByEmail("missing@gmail.com")).thenReturn(Optional.empty());

        UserDetails details = uds.loadUserByUsername("g@gmail.com");
        assertThat(details.getPassword()).isEmpty();
        assertThat(details.isEnabled()).isFalse();
        assertThat(details.getAuthorities()).extracting("authority").containsExactly("ROLE_USER");

        assertThatThrownBy(() -> uds.loadUserByUsername("missing@gmail.com"))
                .isInstanceOf(UsernameNotFoundException.class);

        GoogleIdTokenVerifierImpl unconfigured = new GoogleIdTokenVerifierImpl(new GoogleProperties(""));
        assertThatThrownBy(() -> unconfigured.verify("tok"))
                .isInstanceOf(ApiException.class)
                .extracting("code").isEqualTo(ErrorCode.INTERNAL);
    }
}
