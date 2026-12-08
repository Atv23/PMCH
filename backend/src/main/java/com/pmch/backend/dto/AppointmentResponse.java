package com.pmch.backend.dto;

import java.util.UUID;

public record AppointmentResponse(
        UUID appointmentId,
        String message
) {
}