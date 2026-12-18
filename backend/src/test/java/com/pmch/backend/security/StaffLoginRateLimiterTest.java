package com.pmch.backend.security;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class StaffLoginRateLimiterTest {
    @Test
    void shouldPermitAtMostConfiguredAttemptsPerClient() {
        StaffLoginRateLimiter limiter = new StaffLoginRateLimiter(3, 15);
        assertTrue(limiter.allowAttempt("192.0.2.1"));
        assertTrue(limiter.allowAttempt("192.0.2.1"));
        assertTrue(limiter.allowAttempt("192.0.2.1"));
        assertFalse(limiter.allowAttempt("192.0.2.1"));
        assertFalse(limiter.allowAttempt("192.0.2.1"));
    }

    @Test
    void shouldMaintainIndependentCountersForDifferentClientAddresses() {
        StaffLoginRateLimiter limiter = new StaffLoginRateLimiter(1, 15);
        assertTrue(limiter.allowAttempt("192.0.2.1"));
        assertFalse(limiter.allowAttempt("192.0.2.1"));
        assertTrue(limiter.allowAttempt("192.0.2.2"));
    }

    @Test
    void shouldRejectUnsafeRateLimitConfiguration() {
        assertThrows(IllegalArgumentException.class,
                () -> new StaffLoginRateLimiter(0, 15));
        assertThrows(IllegalArgumentException.class,
                () -> new StaffLoginRateLimiter(5, 0));
        assertThrows(IllegalArgumentException.class,
                () -> new StaffLoginRateLimiter(5, 1441));
    }
}
