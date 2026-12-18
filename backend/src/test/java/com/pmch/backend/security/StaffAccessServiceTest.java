package com.pmch.backend.security;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.lang.reflect.Field;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.*;

class StaffAccessServiceTest {
    private static final BCryptPasswordEncoder ENCODER = new BCryptPasswordEncoder(10);
    private static final String ACCESS = "dummy-access-only";
    private static final String DOCTOR = "dummy-doctor-only";
    private static final String RECEPTION = "dummy-reception-only";

    private StaffAccessService newService(int minutes) {
        return new StaffAccessService(ENCODER,
                ENCODER.encode(ACCESS), ENCODER.encode(DOCTOR),
                ENCODER.encode(RECEPTION), minutes);
    }

    @Test
    void shouldVerifyCorrectPreliminaryPassword() {
        StaffAccessService service = newService(5);
        assertTrue(service.verifyPassword(ACCESS));
        assertFalse(service.verifyPassword("wrong"));
        assertFalse(service.verifyPassword(""));
        assertFalse(service.verifyPassword(null));
    }

    @Test
    void shouldRejectPasswordsOverSeventyTwoUtf8Bytes() {
        StaffAccessService service = newService(5);
        assertFalse(service.verifyPassword("a".repeat(73)));
        assertFalse(service.verifyPassword("é".repeat(37)));
    }

    @Test
    void shouldGrantAndClearPreliminaryAccessPerSession() {
        StaffAccessService service = newService(5);
        MockHttpServletRequest first = new MockHttpServletRequest();
        MockHttpServletRequest second = new MockHttpServletRequest();
        assertFalse(service.hasAccess(first));
        service.grantAccess(first);
        assertTrue(service.hasAccess(first));
        assertFalse(service.hasAccess(second));
        service.clearAccess(first);
        assertFalse(service.hasAccess(first));
    }

    @Test
    void shouldRejectExpiredPreliminaryAccess() throws Exception {
        StaffAccessService service = newService(5);
        MockHttpServletRequest request = new MockHttpServletRequest();
        service.grantAccess(request);
        Field field = StaffAccessService.class.getDeclaredField("ACCESS_EXPIRY_ATTRIBUTE");
        field.setAccessible(true);
        String attribute = (String) field.get(null);
        request.getSession().setAttribute(attribute, System.currentTimeMillis() - 1);
        assertFalse(service.hasAccess(request));
        assertNull(request.getSession().getAttribute(attribute));
    }

    @Test
    void shouldRejectMissingOrReusedCredentialHashes() {
        String hash = ENCODER.encode("dummy");
        assertThrows(IllegalStateException.class,
                () -> new StaffAccessService(ENCODER, "not-a-hash",
                        ENCODER.encode(DOCTOR), ENCODER.encode(RECEPTION), 5));
        assertThrows(IllegalStateException.class,
                () -> new StaffAccessService(ENCODER, hash,
                        hash, ENCODER.encode(RECEPTION), 5));
        assertThrows(IllegalArgumentException.class,
                () -> new StaffAccessService(ENCODER, hash,
                        ENCODER.encode(DOCTOR), ENCODER.encode(RECEPTION), 31));
    }
}
