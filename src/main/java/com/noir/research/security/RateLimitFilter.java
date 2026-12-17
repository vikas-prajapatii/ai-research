package com.noir.research.security;

import com.noir.research.common.ApiError;
import com.noir.research.common.ApiResponse;
import com.noir.research.common.ErrorCode;
import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.Bucket;
import io.github.bucket4j.Refill;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.NonNull;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.AntPathMatcher;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.time.Duration;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Component
@RequiredArgsConstructor
public class RateLimitFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final ObjectMapper objectMapper;

    private final ConcurrentHashMap<String, Bucket> buckets = new ConcurrentHashMap<>();
    private final AntPathMatcher pathMatcher = new AntPathMatcher();

    private static final String API_PREFIX = "/api/v1";

    @Override
    protected void doFilterInternal(@NonNull HttpServletRequest request, @NonNull HttpServletResponse response,
                                    @NonNull FilterChain chain) throws ServletException, IOException {
        Limit limit = resolveLimit(request);
        if (limit != null) {
            String key = limit.category() + ":" + resolveKey(request);
            Bucket bucket = buckets.computeIfAbsent(key, k -> newBucket(limit.capacity(), limit.period()));
            if (!bucket.tryConsume(1)) {
                writeRateLimited(response);
                return;
            }
        }
        chain.doFilter(request, response);
    }

    private record Limit(String category, int capacity, Duration period) {
    }

    private Limit resolveLimit(HttpServletRequest request) {
        String path = request.getRequestURI();
        String method = request.getMethod();
        if (matches(method, path, HttpMethod.POST, API_PREFIX + "/auth/login")) {
            return new Limit("login", 5, Duration.ofMinutes(1));
        }
        if (matches(method, path, HttpMethod.POST, API_PREFIX + "/auth/register")) {
            return new Limit("register", 3, Duration.ofHours(1));
        }
        if (matches(method, path, HttpMethod.POST, API_PREFIX + "/auth/google")) {
            return new Limit("google_auth", 10, Duration.ofMinutes(1));
        }
        if (matches(method, path, HttpMethod.POST, API_PREFIX + "/auth/verify-email")) {
            return new Limit("verify_email", 10, Duration.ofMinutes(1));
        }
        if (matches(method, path, HttpMethod.POST, API_PREFIX + "/auth/resend-otp")) {
            return new Limit("resend_otp", 3, Duration.ofMinutes(1));
        }
        if (matches(method, path, HttpMethod.POST, API_PREFIX + "/auth/forgot-password")) {
            return new Limit("forgot_password", 5, Duration.ofMinutes(1));
        }
        if (matches(method, path, HttpMethod.POST, API_PREFIX + "/auth/reset-password")) {
            return new Limit("reset_password", 5, Duration.ofMinutes(1));
        }
        if (matches(method, path, HttpMethod.POST, API_PREFIX + "/workspaces/*/documents")) {
            return new Limit("upload", 20, Duration.ofHours(1));
        }
        if (path.startsWith(API_PREFIX)) {
            return new Limit("general", 120, Duration.ofMinutes(1));
        }
        return null;
    }

    private boolean matches(String actualMethod, String actualPath, HttpMethod method, String pattern) {
        return actualMethod.equalsIgnoreCase(method.name()) && pathMatcher.match(pattern, actualPath);
    }

    private String resolveKey(HttpServletRequest request) {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            Optional<AuthPrincipal> principal = jwtService.parse(header.substring(7));
            if (principal.isPresent()) {
                return "user:" + principal.get().userId();
            }
        }
        return "ip:" + clientIp(request);
    }

    private String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }

    private Bucket newBucket(int capacity, Duration period) {
        Bandwidth limit = Bandwidth.classic(capacity, Refill.intervally(capacity, period));
        return Bucket.builder().addLimit(limit).build();
    }

    private void writeRateLimited(HttpServletResponse response) throws IOException {
        response.setStatus(ErrorCode.RATE_LIMITED.status().value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        ApiError error = ApiError.of(ErrorCode.RATE_LIMITED,
                "Too many requests — slow down and try again shortly");
        response.getWriter().write(objectMapper.writeValueAsString(
                ApiResponse.error(error, UUID.randomUUID().toString())));
    }
}
