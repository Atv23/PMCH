package com.pmch.backend.controller;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/staff/auth")
public class StaffAuthController {

    @GetMapping("/csrf")
    public ResponseEntity<CsrfResponse> getCsrfToken(
            CsrfToken csrfToken) {

        CsrfResponse response = new CsrfResponse(
                csrfToken.getHeaderName(),
                csrfToken.getParameterName(),
                csrfToken.getToken());

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(response);
    }

    @GetMapping("/me")
    public ResponseEntity<StaffAccountResponse> getAccount(
            Authentication authentication) {

        List<String> roles = authentication.getAuthorities()
                .stream()
                .map(GrantedAuthority::getAuthority)
                .filter(authority ->
                        authority.startsWith("ROLE_"))
                .map(authority ->
                        authority.substring("ROLE_".length()))
                .sorted()
                .toList();

        StaffAccountResponse response =
                new StaffAccountResponse(
                        authentication.getName(),
                        roles);

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(response);
    }

    public record CsrfResponse(
            String headerName,
            String parameterName,
            String token) {
    }

    public record StaffAccountResponse(
            String username,
            List<String> roles) {
    }
}