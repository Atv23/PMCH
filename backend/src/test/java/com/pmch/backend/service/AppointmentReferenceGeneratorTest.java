package com.pmch.backend.service;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertTrue;

class AppointmentReferenceGeneratorTest {
    @Test
    void generatesEightCanonicalCharacters() {
        for (int i = 0; i < 1024; i++) {
            assertTrue(AppointmentReferenceGenerator.generate().matches("[0123456789ABCDEFGHJKMNPQRSTVWXYZ]{8}"));
        }
    }
}
