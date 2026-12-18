package com.pmch.backend.service;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class AppointmentCleanupServiceTest {
    @Test
    void rejectsRetentionBelowDatabaseMinimum() {
        assertThrows(IllegalArgumentException.class, () -> new AppointmentCleanupService(null, null, 11, 12));
        assertThrows(IllegalArgumentException.class, () -> new AppointmentCleanupService(null, null, 12, 11));
        assertDoesNotThrow(() -> new AppointmentCleanupService(null, null, 12, 12));
    }
}
