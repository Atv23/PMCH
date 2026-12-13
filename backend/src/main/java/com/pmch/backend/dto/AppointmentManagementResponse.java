package com.pmch.backend.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

public record AppointmentManagementResponse(
        UUID appointmentId,
        String patientName,
        String doctorId,
        String doctorName,
        String specialization,
        OffsetDateTime appointmentTime,
        String status,
        boolean canModify,
        OffsetDateTime modificationDeadline
) {
}