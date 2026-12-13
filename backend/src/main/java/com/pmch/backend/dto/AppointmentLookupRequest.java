package com.pmch.backend.dto;

import jakarta.validation.constraints.NotNull;
import java.util.UUID;

public record AppointmentLookupRequest(
        @NotNull UUID appointmentId
) {
}