package com.pmch.backend.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

public final class StaffAccessFilter
        extends OncePerRequestFilter {

    private final StaffAccessService accessService;

    public StaffAccessFilter(
            StaffAccessService accessService) {

        this.accessService = accessService;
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

        if (!accessService.hasAccess(request)) {

            response.setStatus(
                    HttpServletResponse.SC_FORBIDDEN);

            response.setContentType("application/json");
            response.setCharacterEncoding("UTF-8");
            response.setHeader("Cache-Control", "no-store");

            response.getWriter().write(
                    """
                    {"message":"Preliminary staff access verification required."}
                    """);

            return;
        }

        filterChain.doFilter(request, response);
    }
}