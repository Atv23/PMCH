package com.pmch.backend.controller;

import com.pmch.backend.security.StaffAccessService;
import com.pmch.backend.security.StaffLoginRateLimiter;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/staff/auth/access")
public class StaffAccessController {

    private final StaffAccessService accessService;
    private final StaffLoginRateLimiter accessRateLimiter;

    public StaffAccessController(
            StaffAccessService accessService,

            @Value("${pmch.staff.access.max-attempts}")
            int maxAttempts,

            @Value("${pmch.staff.access.window-minutes}")
            int windowMinutes) {

        this.accessService = accessService;

        this.accessRateLimiter =
                new StaffLoginRateLimiter(
                        maxAttempts,
                        windowMinutes);
    }

    @GetMapping
    public ResponseEntity<AccessResponse> getAccessStatus(
            HttpServletRequest request) {

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(new AccessResponse(
                        accessService.hasAccess(request)));
    }

    @PostMapping
    public ResponseEntity<Void> verifyAccess(
            @RequestParam(required = false)
            String password,

            HttpServletRequest request) {

        if (!accessRateLimiter.allowAttempt(
                request.getRemoteAddr())) {

            return ResponseEntity.status(429)
                    .cacheControl(CacheControl.noStore())
                    .build();
        }

        if (!accessService.verifyPassword(password)) {

            accessService.clearAccess(request);

            return ResponseEntity.status(401)
                    .cacheControl(CacheControl.noStore())
                    .build();
        }

        accessService.grantAccess(request);

        return ResponseEntity.noContent()
                .cacheControl(CacheControl.noStore())
                .build();
    }

    public record AccessResponse(boolean authorized) {
    }
}