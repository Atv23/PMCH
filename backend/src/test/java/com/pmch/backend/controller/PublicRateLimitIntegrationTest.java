package com.pmch.backend.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {"pmch.public.rate-limit.read-attempts=2", "pmch.public.rate-limit.write-attempts=2"})
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PublicRateLimitIntegrationTest {
    @Autowired private MockMvc mockMvc;

    @Test
    void rejectsExcessRequestsBeforeControllerValidation() throws Exception {
        for (int i = 0; i < 2; i++) {
            mockMvc.perform(post("/api/appointments").with(r -> { r.setRemoteAddr("192.0.2.77"); return r; })
                    .contentType("application/json").content("{}"))
                    .andExpect(status().isBadRequest());
        }
        mockMvc.perform(post("/api/appointments").with(r -> { r.setRemoteAddr("192.0.2.77"); return r; })
                .contentType("application/json").content("{}"))
                .andExpect(status().isTooManyRequests());
        mockMvc.perform(get("/api/appointments/settings").with(r -> { r.setRemoteAddr("192.0.2.77"); return r; }))
                .andExpect(status().isOk());
    }
}
