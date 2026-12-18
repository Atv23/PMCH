package com.pmch.backend.security;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import static org.junit.jupiter.api.Assertions.*;

class PublicAppointmentRateLimitFilterTest {
    private MockHttpServletResponse send(PublicAppointmentRateLimitFilter filter,
            String method, String path, String address) throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest(method, path);
        request.setRemoteAddr(address);
        MockHttpServletResponse response = new MockHttpServletResponse();
        filter.doFilter(request, response, (req, res) -> response.setStatus(204));
        return response;
    }

    @Test
    void limitsWritesAcrossAppointmentOperationsButNotOtherClientsOrReads() throws Exception {
        var filter = new PublicAppointmentRateLimitFilter(2, 2, 15);
        assertEquals(204, send(filter, "POST", "/api/appointments", "client-a").getStatus());
        assertEquals(204, send(filter, "POST", "/api/appointments/cancel", "client-a").getStatus());
        var rejected = send(filter, "POST", "/api/appointments/reschedule", "client-a");
        assertEquals(429, rejected.getStatus());
        assertEquals("no-store", rejected.getHeader("Cache-Control"));
        assertEquals(204, send(filter, "GET", "/api/appointments/availability", "client-a").getStatus());
        assertEquals(204, send(filter, "POST", "/api/appointments", "client-b").getStatus());
    }

    @Test
    void limitsLookupAndAvailabilityWithoutAffectingWritesOrOtherPaths() throws Exception {
        var filter = new PublicAppointmentRateLimitFilter(2, 1, 15);
        assertEquals(204, send(filter, "POST", "/api/appointments/lookup", "client-a").getStatus());
        assertEquals(204, send(filter, "GET", "/api/appointments/availability", "client-a").getStatus());
        assertEquals(429, send(filter, "POST", "/api/appointments/lookup", "client-a").getStatus());
        assertEquals(204, send(filter, "POST", "/api/appointments", "client-a").getStatus());
        assertEquals(204, send(filter, "GET", "/", "client-a").getStatus());
    }
}
