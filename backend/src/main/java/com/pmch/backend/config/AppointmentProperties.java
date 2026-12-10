package com.pmch.backend.config;

import java.time.Duration;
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

        @Min(1)
        int slotIntervalMinutes,

        @Min(0)
        int minimumLeadTimeMinutes,

        @Min(0)
        int maximumAdvanceBookingDays

) {

    public AppointmentProperties {

        if (consultationStart != null
                && consultationEnd != null) {

            if (!consultationEnd.isAfter(consultationStart)) {
                throw new IllegalArgumentException(
                        "Consultation end must be after consultation start."
                );
            }

            if (consultationStart.getSecond() != 0
                    || consultationStart.getNano() != 0
                    || consultationEnd.getSecond() != 0
                    || consultationEnd.getNano() != 0) {

                throw new IllegalArgumentException(
                        "Consultation times must use whole minutes."
                );
            }

            long consultationMinutes = Duration.between(
                    consultationStart,
                    consultationEnd
            ).toMinutes();

            if (slotIntervalMinutes > consultationMinutes) {
                throw new IllegalArgumentException(
                        "Slot interval must not exceed consultation duration."
                );
            }
        }
    }

    @Configuration(proxyBeanMethods = false)
    @EnableConfigurationProperties(AppointmentProperties.class)
    static class Registration {
    }
}