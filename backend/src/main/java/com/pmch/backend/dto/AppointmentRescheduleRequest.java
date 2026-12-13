package com.pmch.backend.dto;

import jakarta.validation.constraints.NotNull;
import java.time.OffsetDateTime;
import java.util.UUID;

public record AppointmentRescheduleRequest(
        @NotNull UUID appointmentId,
        @NotNull OffsetDateTime appointmentTime
) {
}