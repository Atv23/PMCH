package com.pmch.backend.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/** Per-client, bounded, in-memory limits for public appointment requests. */
public final class PublicAppointmentRateLimitFilter extends OncePerRequestFilter {
    private final StaffLoginRateLimiter reads;
    private final StaffLoginRateLimiter writes;

    public PublicAppointmentRateLimitFilter(int readAttempts, int writeAttempts, int windowMinutes) {
        reads = new StaffLoginRateLimiter(readAttempts, windowMinutes);
        writes = new StaffLoginRateLimiter(writeAttempts, windowMinutes);
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {
        String path = request.getRequestURI().substring(request.getContextPath().length());
        if (path.equals("/api/appointments") || path.startsWith("/api/appointments/")) {
            // Lookup is a POST but does not modify data. Keep it in the read bucket.
            boolean read = "GET".equals(request.getMethod())
                    || "HEAD".equals(request.getMethod())
                    || ("POST".equals(request.getMethod()) && path.equals("/api/appointments/lookup"));
            StaffLoginRateLimiter limiter = read ? reads : writes;
            // Trust the container's remote address, not arbitrary forwarded headers.
            if (!limiter.allowAttempt(request.getRemoteAddr())) {
                response.setStatus(429);
                response.setContentType("application/json");
                response.setCharacterEncoding("UTF-8");
                response.setHeader("Cache-Control", "no-store");
                response.getWriter().write("{\"message\":\"Too many appointment requests. Please try again later.\"}");
                return;
            }
        }
        chain.doFilter(request, response);
    }
}
