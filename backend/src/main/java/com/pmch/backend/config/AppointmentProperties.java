
package com.pmch.backend.config;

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
                && consultationEnd != null
                && !consultationEnd.isAfter(consultationStart)) {

            throw new IllegalArgumentException(
                    "Consultation end must be after consultation start."
            );
        }
    }

    @Configuration(proxyBeanMethods = false)
    @EnableConfigurationProperties(AppointmentProperties.class)
    static class Registration {
    }
}
