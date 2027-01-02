package com.pmch.backend.service;

import com.pmch.backend.exception.InvalidAppointmentRequestException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import static org.junit.jupiter.api.Assertions.*;

class AppointmentReferenceTest {
    @Test
    void acceptsOnlyCanonicalAlphabetAfterNormalization() {
        assertEquals("K7M4X9P2", AppointmentReference.normalize("  k7m4-x9p2  "));
        assertEquals("00111101", AppointmentReference.normalize("OoIi-Ll0I"));
        assertEquals("00000000", AppointmentReference.normalize("00000000"));
        for (char c : "0123456789ABCDEFGHJKMNPQRSTVWXYZ".toCharArray()) {
            String value = String.valueOf(c).repeat(8);
            assertEquals(value, AppointmentReference.normalize(value));
        }
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {" ", "1234567", "123456789", "K7-M4X9P2", "K7M4--X9P2", "1234 5678",
            "K7M4X9PU", "K7M4X9Pu", "K7M4X9P!", "１２３４５６７８", "1234567ı", "1234567ſ"})
    void rejectsMalformedValues(String value) {
        assertThrows(InvalidAppointmentRequestException.class, () -> AppointmentReference.normalize(value));
    }
}
