package com.pmch.backend.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

public final class StaffLoginRateLimitFilter
        extends OncePerRequestFilter {

    private final StaffLoginRateLimiter rateLimiter;

    public StaffLoginRateLimitFilter(
            StaffLoginRateLimiter rateLimiter) {

        this.rateLimiter = rateLimiter;
    }

    @Override
    protected boolean shouldNotFilter(
            HttpServletRequest request) {

        return !("POST".equals(request.getMethod())
                && "/api/staff/auth/login".equals(
                        request.getServletPath()));
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain)
            throws ServletException, IOException {

        String clientAddress = request.getRemoteAddr();

        if (!rateLimiter.allowAttempt(clientAddress)) {

            response.setStatus(429);
            response.setContentType("application/json");
            response.setCharacterEncoding("UTF-8");
            response.setHeader("Cache-Control", "no-store");

            response.getWriter().write(
                    """
                    {"message":"Too many login attempts. Please try again later."}
                    """);

            return;
        }

        filterChain.doFilter(request, response);
    }
}