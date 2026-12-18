package com.pmch.backend.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.util.WebUtils;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

public final class StaffAccessFilter extends OncePerRequestFilter {

    private final StaffAccessService accessService;

    public StaffAccessFilter(StaffAccessService accessService) {
        this.accessService = accessService;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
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

        HttpSession session = request.getSession(false);

        if (session == null) {
            rejectAccess(response);
            return;
        }

        synchronized (WebUtils.getSessionMutex(session)) {

            if (!accessService.hasAccess(request)) {
                rejectAccess(response);
                return;
            }
            String password = request.getParameter("password");

            if (password == null
                    || password.isEmpty()
                    || password.getBytes(StandardCharsets.UTF_8).length > 72) {

                response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                response.setHeader("Cache-Control", "no-store");
                return;
            }

            filterChain.doFilter(request, response);
        }
    }

    private void rejectAccess(HttpServletResponse response)
            throws IOException {

        response.setStatus(HttpServletResponse.SC_FORBIDDEN);
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        response.setHeader("Cache-Control", "no-store");

        response.getWriter().write(
                """
                        {"message":"Preliminary staff access verification required."}
                        """);
    }
}