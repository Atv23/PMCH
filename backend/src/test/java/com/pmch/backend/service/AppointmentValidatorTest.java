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
            Instant.parse("2027-01-15T04:30:00Z"), ZoneOffset.UTC);
    private AppointmentValidator validator;

    private static AppointmentProperties properties() {
        return new AppointmentProperties(ZoneId.of("Asia/Kolkata"),
                LocalTime.of(10, 0), LocalTime.of(16, 0),
                LocalTime.of(11, 0), LocalTime.of(13, 0),
                15, 30, 3, 180);
    }

    @BeforeEach
    void setUp() {
        validator = new AppointmentValidator(properties());
    }

    private AppointmentRequest request(String time) {
        return new AppointmentRequest("Dummy", "Patient", "9876543210",
                OffsetDateTime.parse(time), "DOC001");
    }

    private void assertValid(String time) {
        assertDoesNotThrow(() -> validator.validate(request(time), FIXED_CLOCK));
    }

    private void assertInvalid(String time) {
        assertThrows(InvalidAppointmentRequestException.class,
                () -> validator.validate(request(time), FIXED_CLOCK));
    }

    @Test void shouldAcceptValidFutureAppointment() {
        assertValid("2027-01-16T10:30:00+05:30");
    }

    @Test void shouldAcceptExactMinimumLeadTime() {
        assertValid("2027-01-15T10:30:00+05:30");
    }

    @Test void shouldRejectInsufficientLeadTime() {
        assertInvalid("2027-01-15T10:15:00+05:30");
    }

    @Test void shouldRejectCurrentTime() {
        assertInvalid("2027-01-15T10:00:00+05:30");
    }

    @Test void shouldRejectPastTime() {
        assertInvalid("2027-01-15T09:45:00+05:30");
    }

    @Test void shouldRejectPastDate() {
        assertInvalid("2027-01-14T10:30:00+05:30");
    }

    @Test void shouldAcceptMaximumAdvanceBookingDate() {
        assertValid("2027-01-18T10:30:00+05:30");
    }

    @Test void shouldRejectBeyondMaximumAdvanceBookingDate() {
        assertInvalid("2027-01-19T10:30:00+05:30");
    }

    @Test void shouldAcceptConsultationStartTime() {
        assertValid("2027-01-16T10:00:00+05:30");
    }

    @Test void shouldRejectBeforeConsultationHours() {
        assertInvalid("2027-01-16T09:45:00+05:30");
    }

    @Test void shouldAcceptLastConsultationSlot() {
        assertValid("2027-01-16T15:45:00+05:30");
    }

    @Test void shouldRejectConsultationEndTime() {
        assertInvalid("2027-01-16T16:00:00+05:30");
    }

    @Test void shouldRejectAfterConsultationHours() {
        assertInvalid("2027-01-16T16:15:00+05:30");
    }

    @Test void shouldRejectTimeOutsideSlotInterval() {
        assertInvalid("2027-01-16T10:17:00+05:30");
    }

    @Test void shouldRejectNonZeroSeconds() {
        assertInvalid("2027-01-16T10:30:15+05:30");
    }

    @Test void shouldRejectNonZeroNanoseconds() {
        assertInvalid("2027-01-16T10:30:00.001+05:30");
    }

    @Test void shouldValidateEquivalentUtcTime() {
        assertValid("2027-01-16T05:00:00Z");
    }

    @Test void shouldRejectUnknownDoctor() {
        assertThrows(InvalidAppointmentRequestException.class,
                () -> validator.validate(new AppointmentRequest(
                        "Dummy", "Patient", "9876543210",
                        OffsetDateTime.parse("2027-01-16T10:30:00+05:30"), "UNKNOWN"),
                        FIXED_CLOCK));
    }

    @Test void shouldAcceptSecondConfiguredDoctor() {
        assertDoesNotThrow(() -> validator.validate(new AppointmentRequest(
                "Dummy", "Patient", "9876543210",
                OffsetDateTime.parse("2027-01-16T10:30:00+05:30"), "DOC002"),
                FIXED_CLOCK));
    }

    @Test void shouldRejectNameContainingNumbers() {
        assertThrows(InvalidAppointmentRequestException.class,
                () -> validator.validate(new AppointmentRequest(
                        "Dummy123", "Patient", "9876543210",
                        OffsetDateTime.parse("2027-01-16T10:30:00+05:30"), "DOC001"),
                        FIXED_CLOCK));
    }

    @Test void shouldRejectNameContainingOnlyPunctuation() {
        assertThrows(InvalidAppointmentRequestException.class,
                () -> validator.validate(new AppointmentRequest(
                        "...", "Patient", "9876543210",
                        OffsetDateTime.parse("2027-01-16T10:30:00+05:30"), "DOC001"),
                        FIXED_CLOCK));
    }

    @Test void shouldAcceptUnicodeNames() {
        assertDoesNotThrow(() -> validator.validate(new AppointmentRequest(
                "ಪರೀಕ್ಷೆ", "ರೋಗಿ", "9876543210",
                OffsetDateTime.parse("2027-01-16T10:30:00+05:30"), "DOC001"),
                FIXED_CLOCK));
    }

    @Test void shouldRespectChangedMinimumLeadTime() {
        AppointmentProperties p = new AppointmentProperties(
                ZoneId.of("Asia/Kolkata"), LocalTime.of(10, 0),
                LocalTime.of(16, 0), LocalTime.of(11, 0),
                LocalTime.of(13, 0), 15, 120, 3, 180);
        AppointmentValidator custom = new AppointmentValidator(p);
        assertThrows(InvalidAppointmentRequestException.class,
                () -> custom.validate(request("2027-01-15T11:45:00+05:30"), FIXED_CLOCK));
        assertDoesNotThrow(() ->
                custom.validate(request("2027-01-15T12:00:00+05:30"), FIXED_CLOCK));
    }

    @Test void shouldAcceptSundayStartAndLastSlot() {
        assertValid("2027-01-17T11:00:00+05:30");
        assertValid("2027-01-17T12:45:00+05:30");
    }

    @Test void shouldRejectSundayOutsideSpecialHours() {
        assertInvalid("2027-01-17T10:45:00+05:30");
        assertInvalid("2027-01-17T13:00:00+05:30");
    }

    @Test void shouldRejectInvalidConfigurationWindows() {
        assertThrows(IllegalArgumentException.class,
                () -> new AppointmentProperties(ZoneId.of("Asia/Kolkata"),
                        LocalTime.of(10, 0), LocalTime.of(16, 0),
                        LocalTime.of(13, 0), LocalTime.of(11, 0),
                        15, 30, 3, 180));
        assertThrows(IllegalArgumentException.class,
                () -> new AppointmentProperties(ZoneId.of("Asia/Kolkata"),
                        LocalTime.of(10, 0), LocalTime.of(16, 0),
                        LocalTime.of(11, 0), LocalTime.of(11, 10),
                        15, 30, 3, 180));
        assertThrows(IllegalArgumentException.class,
                () -> new AppointmentProperties(ZoneId.of("Asia/Kolkata"),
                        LocalTime.of(10, 0, 1), LocalTime.of(16, 0),
                        LocalTime.of(11, 0), LocalTime.of(13, 0),
                        15, 30, 3, 180));
    }
}
