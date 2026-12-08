
package com.pmch.backend.service;

import com.pmch.backend.config.AppointmentProperties;
import com.pmch.backend.dto.AppointmentRequest;
import com.pmch.backend.exception.InvalidAppointmentRequestException;

import org.springframework.stereotype.Component;

import java.text.Normalizer;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZonedDateTime;
import java.time.temporal.ChronoUnit;
import java.util.Set;
import java.util.regex.Pattern;

@Component
public class AppointmentValidator {

    private static final Pattern NAME_PATTERN = Pattern.compile("[\\p{L}\\p{M} .'’\\-]+");

    private static final Pattern LETTER_PATTERN = Pattern.compile("\\p{L}");

    private static final Set<String> VALID_DOCTOR_IDS = Set.of("DOC001", "DOC002");

    private final AppointmentProperties properties;

    public AppointmentValidator(
            AppointmentProperties properties) {

        this.properties = properties;
    }

    public void validate(AppointmentRequest request) {

        validate(request, Clock.systemUTC());
    }

    void validate(
            AppointmentRequest request,
            Clock clock) {

        validateName(request.firstName());
        validateName(request.lastName());

        validateDoctor(request.doctorId());

        validateAppointmentTime(request, clock);
    }

    private void validateName(String value) {

        if (value == null || value.length() > 100) {
            throw new InvalidAppointmentRequestException(
                    "Invalid patient name.");
        }

        String name = Normalizer.normalize(
                value.strip(),
                Normalizer.Form.NFC);

        if (!NAME_PATTERN.matcher(name).matches()
                || !LETTER_PATTERN.matcher(name).find()) {

            throw new InvalidAppointmentRequestException(
                    "Invalid patient name.");
        }
    }

    private void validateDoctor(String doctorId) {

        if (doctorId == null
                || !VALID_DOCTOR_IDS.contains(doctorId)) {

            throw new InvalidAppointmentRequestException(
                    "Please select a valid doctor.");
        }
    }

    private void validateAppointmentTime(
            AppointmentRequest request,
            Clock clock) {

        if (request.appointmentTime() == null) {
            throw new InvalidAppointmentRequestException(
                    "Please select an appointment date and time.");
        }

        Instant now = clock.instant();

        Instant requestedInstant = request.appointmentTime().toInstant();

        Instant earliestAllowedTime = now.plus(
                properties.minimumLeadTimeMinutes(),
                ChronoUnit.MINUTES);

        if (!requestedInstant.isAfter(now)
                || requestedInstant.isBefore(
                        earliestAllowedTime)) {

            throw new InvalidAppointmentRequestException(
                    "Please select a later appointment time.");
        }

        ZonedDateTime hospitalAppointmentTime = requestedInstant.atZone(
                properties.timezone());

        LocalDate today = now
                .atZone(properties.timezone())
                .toLocalDate();

        LocalDate maximumBookingDate = today.plusDays(
                properties.maximumAdvanceBookingDays());

        LocalDate requestedDate = hospitalAppointmentTime.toLocalDate();

        if (requestedDate.isBefore(today)
                || requestedDate.isAfter(maximumBookingDate)) {

            throw new InvalidAppointmentRequestException(
                    "Appointment date is outside the permitted booking period.");
        }

        LocalTime requestedTime = hospitalAppointmentTime.toLocalTime();

        LocalTime consultationStart = properties.consultationStart();

        LocalTime consultationEnd = properties.consultationEnd();

        int interval = properties.slotIntervalMinutes();

        long requestedMinute = requestedTime.toSecondOfDay() / 60;

        long startMinute = consultationStart.toSecondOfDay() / 60;

        long endMinute = consultationEnd.toSecondOfDay() / 60;

        if (requestedTime.getSecond() != 0
                || requestedTime.getNano() != 0
                || requestedMinute < startMinute
                || requestedMinute + interval > endMinute) {

            throw new InvalidAppointmentRequestException(
                    "Please select a valid consultation time slot.");
        }

        long minutesFromStart = requestedMinute - startMinute;

        if (minutesFromStart % interval != 0) {

            throw new InvalidAppointmentRequestException(
                    "Please select a valid consultation time slot.");
        }
    }
}
