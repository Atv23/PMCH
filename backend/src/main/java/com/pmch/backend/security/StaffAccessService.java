package com.pmch.backend.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.util.WebUtils;

import java.nio.charset.StandardCharsets;
import java.time.Duration;

@Service
public class StaffAccessService {

    private static final String ACCESS_EXPIRY_ATTRIBUTE =
            StaffAccessService.class.getName() + ".ACCESS_EXPIRY";

    private final PasswordEncoder passwordEncoder;
    private final String accessPasswordHash;
    private final long accessDurationMillis;

    public StaffAccessService(
            PasswordEncoder passwordEncoder,

            @Value("${pmch.staff.access-password-hash}")
            String accessPasswordHash,

            @Value("${pmch.staff.doctor-password-hash}")
            String doctorPasswordHash,

            @Value("${pmch.staff.reception-password-hash}")
            String receptionPasswordHash,

            @Value("${pmch.staff.access.validity-minutes}")
            int validityMinutes) {

        if (accessPasswordHash == null
                || !accessPasswordHash.matches(
                        "\\$2[aby]\\$(1[0-4])\\$[./A-Za-z0-9]{53}")) {

            throw new IllegalStateException(
                    "Invalid staff access BCrypt password hash configuration.");
        }

        if (accessPasswordHash.equals(doctorPasswordHash)
                || accessPasswordHash.equals(receptionPasswordHash)) {

            throw new IllegalStateException(
                    "Staff access must use separate credentials.");
        }

        if (validityMinutes < 1 || validityMinutes > 30) {

            throw new IllegalArgumentException(
                    "Invalid staff access validity configuration.");
        }

        this.passwordEncoder = passwordEncoder;
        this.accessPasswordHash = accessPasswordHash;
        this.accessDurationMillis =
                Duration.ofMinutes(validityMinutes).toMillis();
    }

    public boolean verifyPassword(String password) {

        if (password == null
                || password.isEmpty()
                || password.getBytes(StandardCharsets.UTF_8).length > 72) {

            return false;
        }

        return passwordEncoder.matches(
                password,
                accessPasswordHash);
    }

    public void grantAccess(HttpServletRequest request) {

        HttpSession session = request.getSession(true);

        synchronized (WebUtils.getSessionMutex(session)) {

            session.setAttribute(
                    ACCESS_EXPIRY_ATTRIBUTE,
                    System.currentTimeMillis() + accessDurationMillis);
        }
    }

    public boolean hasAccess(HttpServletRequest request) {

        HttpSession session = request.getSession(false);

        if (session == null) {
            return false;
        }

        synchronized (WebUtils.getSessionMutex(session)) {

            Object expiry =
                    session.getAttribute(ACCESS_EXPIRY_ATTRIBUTE);

            if (expiry instanceof Long expiresAt
                    && expiresAt > System.currentTimeMillis()) {

                return true;
            }

            session.removeAttribute(ACCESS_EXPIRY_ATTRIBUTE);

            return false;
        }
    }

    public void clearAccess(HttpServletRequest request) {

        HttpSession session = request.getSession(false);

        if (session != null) {

            synchronized (WebUtils.getSessionMutex(session)) {

                session.removeAttribute(ACCESS_EXPIRY_ATTRIBUTE);
            }
        }
    }
}