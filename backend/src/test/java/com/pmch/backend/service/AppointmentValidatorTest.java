package com.pmch.backend.service;

import com.pmch.backend.config.AppointmentProperties;
import com.pmch.backend.dto.AppointmentRequest;
import com.pmch.backend.exception.InvalidAppointmentRequestException;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;

import static org.junit.jupiter.api.Assertions.*;

class AppointmentValidatorTest {

    private static final Clock FIXED_CLOCK = Clock.fixed(
            Instant.parse("2027-01-15T04:30:00Z"),
            ZoneOffset.UTC
    );

    private AppointmentValidator validator;

    @BeforeEach
    void setUp() {

        AppointmentProperties properties =
                new AppointmentProperties(
                        ZoneId.of("Asia/Kolkata"),
                        LocalTime.of(9, 0),
                        LocalTime.of(18, 0),
                        15,
                        30,
                        60
                );

        validator = new AppointmentValidator(properties);
    }

    private AppointmentRequest request(
            String appointmentTime) {

        return new AppointmentRequest(
                "Dummy",
                "Patient",
                "9876543210",
                OffsetDateTime.parse(appointmentTime),
                "DOC001"
        );
    }

    private void assertValid(String appointmentTime) {

        assertDoesNotThrow(() ->
                validator.validate(
                        request(appointmentTime),
                        FIXED_CLOCK
                )
        );
    }

    private void assertInvalid(String appointmentTime) {

        assertThrows(
                InvalidAppointmentRequestException.class,
                () -> validator.validate(
                        request(appointmentTime),
                        FIXED_CLOCK
                )
        );
    }

    @Test
    void shouldAcceptValidFutureAppointment() {

        assertValid("2027-01-16T10:30:00+05:30");
    }

    @Test
    void shouldAcceptExactMinimumLeadTime() {

        assertValid("2027-01-15T10:30:00+05:30");
    }

    @Test
    void shouldRejectInsufficientLeadTime() {

        assertInvalid("2027-01-15T10:15:00+05:30");
    }

    @Test
    void shouldRejectCurrentTime() {

        assertInvalid("2027-01-15T10:00:00+05:30");
    }

    @Test
    void shouldRejectPastTime() {

        assertInvalid("2027-01-15T09:45:00+05:30");
    }

    @Test
    void shouldRejectPastDate() {

        assertInvalid("2027-01-14T10:30:00+05:30");
    }

    @Test
    void shouldAcceptMaximumAdvanceBookingDate() {

        assertValid("2027-03-16T10:30:00+05:30");
    }

    @Test
    void shouldRejectBeyondMaximumAdvanceBookingDate() {

        assertInvalid("2027-03-17T10:30:00+05:30");
    }

    @Test
    void shouldAcceptConsultationStartTime() {

        assertValid("2027-01-16T09:00:00+05:30");
    }

    @Test
    void shouldRejectBeforeConsultationHours() {

        assertInvalid("2027-01-16T08:45:00+05:30");
    }

    @Test
    void shouldAcceptLastConsultationSlot() {

        assertValid("2027-01-16T17:45:00+05:30");
    }

    @Test
    void shouldRejectConsultationEndTime() {

        assertInvalid("2027-01-16T18:00:00+05:30");
    }

    @Test
    void shouldRejectAfterConsultationHours() {

        assertInvalid("2027-01-16T18:15:00+05:30");
    }

    @Test
    void shouldRejectTimeOutsideSlotInterval() {

        assertInvalid("2027-01-16T10:17:00+05:30");
    }

    @Test
    void shouldRejectNonZeroSeconds() {

        assertInvalid("2027-01-16T10:30:15+05:30");
    }

    @Test
    void shouldRejectNonZeroNanoseconds() {

        assertInvalid("2027-01-16T10:30:00.001+05:30");
    }

    @Test
    void shouldValidateEquivalentUtcTime() {

        assertValid("2027-01-16T05:00:00Z");
    }

    @Test
    void shouldRejectUnknownDoctor() {

        AppointmentRequest request = new AppointmentRequest(
                "Dummy",
                "Patient",
                "9876543210",
                OffsetDateTime.parse(
                        "2027-01-16T10:30:00+05:30"
                ),
                "UNKNOWN"
        );

        assertThrows(
                InvalidAppointmentRequestException.class,
                () -> validator.validate(request, FIXED_CLOCK)
        );
    }

    @Test
    void shouldAcceptSecondConfiguredDoctor() {

        AppointmentRequest request = new AppointmentRequest(
                "Dummy",
                "Patient",
                "9876543210",
                OffsetDateTime.parse(
                        "2027-01-16T10:30:00+05:30"
                ),
                "DOC002"
        );

        assertDoesNotThrow(() ->
                validator.validate(request, FIXED_CLOCK)
        );
    }

    @Test
    void shouldRejectNameContainingNumbers() {

        AppointmentRequest request = new AppointmentRequest(
                "Dummy123",
                "Patient",
                "9876543210",
                OffsetDateTime.parse(
                        "2027-01-16T10:30:00+05:30"
                ),
                "DOC001"
        );

        assertThrows(
                InvalidAppointmentRequestException.class,
                () -> validator.validate(request, FIXED_CLOCK)
        );
    }

    @Test
    void shouldRejectNameContainingOnlyPunctuation() {

        AppointmentRequest request = new AppointmentRequest(
                "...",
                "Patient",
                "9876543210",
                OffsetDateTime.parse(
                        "2027-01-16T10:30:00+05:30"
                ),
                "DOC001"
        );

        assertThrows(
                InvalidAppointmentRequestException.class,
                () -> validator.validate(request, FIXED_CLOCK)
        );
    }

    @Test
    void shouldAcceptUnicodeNames() {

        AppointmentRequest request = new AppointmentRequest(
                "ಪರೀಕ್ಷೆ",
                "ರೋಗಿ",
                "9876543210",
                OffsetDateTime.parse(
                        "2027-01-16T10:30:00+05:30"
                ),
                "DOC001"
        );

        assertDoesNotThrow(() ->
                validator.validate(request, FIXED_CLOCK)
        );
    }

    @Test
    void shouldRespectChangedMinimumLeadTime() {

        AppointmentProperties customProperties =
                new AppointmentProperties(
                        ZoneId.of("Asia/Kolkata"),
                        LocalTime.of(9, 0),
                        LocalTime.of(18, 0),
                        15,
                        120,
                        60
                );

        AppointmentValidator customValidator =
                new AppointmentValidator(customProperties);

        assertThrows(
                InvalidAppointmentRequestException.class,
                () -> customValidator.validate(
                        request("2027-01-15T11:45:00+05:30"),
                        FIXED_CLOCK
                )
        );

        assertDoesNotThrow(() ->
                customValidator.validate(
                        request("2027-01-15T12:00:00+05:30"),
                        FIXED_CLOCK
                )
        );
    }
}
