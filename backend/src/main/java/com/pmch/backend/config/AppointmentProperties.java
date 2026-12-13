package com.pmch.backend.config;

import java.time.DayOfWeek;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties(prefix = "pmch.appointment")
public record AppointmentProperties(

        @NotNull
        ZoneId timezone,

        @NotNull
        LocalTime consultationStart,

        @NotNull
        LocalTime consultationEnd,

        @NotNull
        LocalTime sundayConsultationStart,

        @NotNull
        LocalTime sundayConsultationEnd,

        @Min(1)
        int slotIntervalMinutes,

        @Min(0)
        int minimumLeadTimeMinutes,

        @Min(0)
        int maximumAdvanceBookingDays

) {

    public AppointmentProperties {

        validateConsultationWindow(
                consultationStart,
                consultationEnd,
                slotIntervalMinutes
        );

        validateConsultationWindow(
                sundayConsultationStart,
                sundayConsultationEnd,
                slotIntervalMinutes
        );
    }

    private static void validateConsultationWindow(
            LocalTime start,
            LocalTime end,
            int slotIntervalMinutes) {

        if (start == null || end == null) {
            return;
        }

        if (!end.isAfter(start)) {

            throw new IllegalArgumentException(
                    "Consultation end must be after consultation start."
            );
        }

        if (start.getSecond() != 0
                || start.getNano() != 0
                || end.getSecond() != 0
                || end.getNano() != 0) {

            throw new IllegalArgumentException(
                    "Consultation times must use whole minutes."
            );
        }

        long consultationMinutes =
                Duration.between(start, end).toMinutes();

        if (slotIntervalMinutes > consultationMinutes) {

            throw new IllegalArgumentException(
                    "Slot interval must not exceed consultation duration."
            );
        }
    }

    public LocalTime consultationStartFor(LocalDate date) {

        return date.getDayOfWeek() == DayOfWeek.SUNDAY
                ? sundayConsultationStart
                : consultationStart;
    }

    public LocalTime consultationEndFor(LocalDate date) {

        return date.getDayOfWeek() == DayOfWeek.SUNDAY
                ? sundayConsultationEnd
                : consultationEnd;
    }

    @Configuration(proxyBeanMethods = false)
    @EnableConfigurationProperties(AppointmentProperties.class)
    static class Registration {
    }
}