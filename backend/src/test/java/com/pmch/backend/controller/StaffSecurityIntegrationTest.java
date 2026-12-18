package com.pmch.backend.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class StaffSecurityIntegrationTest {
    // The hashes in application-test.properties encode these dummy passwords.
    private static final String ACCESS_PASSWORD = "test-only-access-123";
    private static final String DOCTOR_PASSWORD = "test-only-doctor-456";
    private static final String RECEPTION_PASSWORD = "test-only-reception-789";

    @Autowired private MockMvc mockMvc;
    // JUnit uses a new test instance per method; isolate request counters.
    private final String clientAddress = "test-client-" + java.util.UUID.randomUUID();

    private org.springframework.test.web.servlet.request.RequestPostProcessor client() {
        return request -> {
            request.setRemoteAddr(clientAddress);
            return request;
        };
    }

    private MockHttpSession newSession() {
        return new MockHttpSession();
    }

    private String csrf(MockHttpSession session) throws Exception {
        String response = mockMvc.perform(get("/api/staff/auth/csrf").session(session))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.headerName").isNotEmpty())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andReturn().getResponse().getContentAsString();
        return com.jayway.jsonpath.JsonPath.read(response, "$.token");
    }

    private void authorize(MockHttpSession session) throws Exception {
        String token = csrf(session);
        mockMvc.perform(post("/api/staff/auth/access").session(session).with(client())
                        .header("X-CSRF-TOKEN", token)
                        .param("password", ACCESS_PASSWORD))
                .andExpect(status().isNoContent());
    }

    private void login(MockHttpSession session, String role, String password) throws Exception {
        authorize(session);
        String token = csrf(session);
        mockMvc.perform(post("/api/staff/auth/login")
                        .servletPath("/api/staff/auth/login").session(session).with(client())
                        .header("X-CSRF-TOKEN", token)
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .param("username", role)
                        .param("password", password))
                .andExpect(status().isNoContent());
    }

    @Test
    void shouldPreventUnauthorizedStaffDashboardReads() throws Exception {
        mockMvc.perform(get("/api/staff/appointments"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/staff/availability"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/staff/auth/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void shouldRequireCsrfForPreliminaryVerification() throws Exception {
        mockMvc.perform(post("/api/staff/auth/access")
                        .param("password", ACCESS_PASSWORD))
                .andExpect(status().isForbidden());
    }

    @Test
    void shouldRequirePreliminaryVerificationBeforeRoleLogin() throws Exception {
        MockHttpSession session = newSession();
        String token = csrf(session);
        mockMvc.perform(post("/api/staff/auth/login")
                        .servletPath("/api/staff/auth/login").session(session).with(client())
                        .header("X-CSRF-TOKEN", token)
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .param("username", "doctor")
                        .param("password", DOCTOR_PASSWORD))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/staff/auth/me").session(session))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void shouldRejectInvalidPreliminaryPassword() throws Exception {
        MockHttpSession session = newSession();
        String token = csrf(session);
        mockMvc.perform(post("/api/staff/auth/access").session(session).with(client())
                        .header("X-CSRF-TOKEN", token)
                        .param("password", "incorrect"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/staff/auth/access").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.authorized").value(false));
    }

    @Test
    void shouldRejectLoginPasswordLongerThanBcryptLimit() throws Exception {
        MockHttpSession session = newSession();
        authorize(session);
        String token = csrf(session);
        mockMvc.perform(post("/api/staff/auth/login")
                        .servletPath("/api/staff/auth/login").session(session).with(client())
                        .header("X-CSRF-TOKEN", token)
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .param("username", "doctor")
                        .param("password", "a".repeat(73)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void shouldCountMalformedPasswordsTowardsLoginRateLimit() throws Exception {
        MockHttpSession session = newSession();
        authorize(session);
        String token = csrf(session);
        for (String password : new String[]{null, "", "a".repeat(73), "", "a".repeat(73)}) {
            var request = post("/api/staff/auth/login")
                    .servletPath("/api/staff/auth/login").session(session).with(client())
                    .header("X-CSRF-TOKEN", token)
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .param("username", "doctor");
            if (password != null) request.param("password", password);
            mockMvc.perform(request).andExpect(status().isUnauthorized());
        }
        mockMvc.perform(post("/api/staff/auth/login")
                        .servletPath("/api/staff/auth/login").session(session).with(client())
                        .header("X-CSRF-TOKEN", token)
                        .param("username", "doctor").param("password", DOCTOR_PASSWORD))
                .andExpect(status().isTooManyRequests());
    }

    @Test
    void receptionCanViewDashboardsButCannotModifyAvailability() throws Exception {
        MockHttpSession session = newSession();
        login(session, "reception", RECEPTION_PASSWORD);
        mockMvc.perform(get("/api/staff/auth/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("reception"))
                .andExpect(jsonPath("$.roles[0]").value("RECEPTION"));
        mockMvc.perform(get("/api/staff/appointments").session(session))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/staff/availability").session(session))
                .andExpect(status().isOk());
        String token = csrf(session);
        mockMvc.perform(post("/api/staff/availability").session(session)
                        .header("X-CSRF-TOKEN", token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"doctorId":"DOC001",
                                 "startTime":"2028-01-10T10:00:00+05:30",
                                 "endTime":"2028-01-10T12:00:00+05:30",
                                 "reason":"Dummy"}
                                """))
                .andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/staff/availability/"
                        + java.util.UUID.randomUUID()).session(session)
                        .header("X-CSRF-TOKEN", token))
                .andExpect(status().isForbidden());
    }

    @Test
    void doctorCanAuthenticateButAvailabilityWritesStillRequireCsrf() throws Exception {
        MockHttpSession session = newSession();
        login(session, "doctor", DOCTOR_PASSWORD);
        mockMvc.perform(get("/api/staff/auth/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("doctor"))
                .andExpect(jsonPath("$.roles[0]").value("DOCTOR"));
        mockMvc.perform(post("/api/staff/availability").session(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"doctorId":"DOC001",
                                 "startTime":"2028-01-10T10:00:00+05:30",
                                 "endTime":"2028-01-10T12:00:00+05:30"}
                                """))
                .andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/staff/availability/"
                        + java.util.UUID.randomUUID()).session(session))
                .andExpect(status().isForbidden());
    }

    @Test
    void logoutInvalidatesSessionAndRequiresFreshPreliminaryAccess() throws Exception {
        MockHttpSession session = newSession();
        login(session, "doctor", DOCTOR_PASSWORD);
        String token = csrf(session);
        mockMvc.perform(post("/api/staff/auth/logout").session(session)
                        .header("X-CSRF-TOKEN", token))
                .andExpect(status().isNoContent())
                .andExpect(header().string("Cache-Control", "no-store"));
        mockMvc.perform(get("/api/staff/auth/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void shouldKeepSeparateStaffSessionsIndependent() throws Exception {
        MockHttpSession doctor = newSession();
        MockHttpSession reception = newSession();
        login(doctor, "doctor", DOCTOR_PASSWORD);
        mockMvc.perform(get("/api/staff/auth/me").session(reception))
                .andExpect(status().isUnauthorized());
        login(reception, "reception", RECEPTION_PASSWORD);
        mockMvc.perform(get("/api/staff/auth/me").session(doctor))
                .andExpect(jsonPath("$.username").value("doctor"));
        mockMvc.perform(get("/api/staff/auth/me").session(reception))
                .andExpect(jsonPath("$.username").value("reception"));
    }
}
