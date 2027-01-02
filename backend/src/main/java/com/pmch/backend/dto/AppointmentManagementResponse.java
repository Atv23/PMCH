package com.pmch.backend.dto;

import java.time.OffsetDateTime;

public record AppointmentManagementResponse(
        String appointmentReference,
        String patientName,
        String doctorId,
        String doctorName,
        String specialization,
        OffsetDateTime appointmentTime,
        String status,
        boolean canModify,
        OffsetDateTime modificationDeadline
) {
    @Override
    public String toString() {
        return "AppointmentManagementResponse[REDACTED]";
    }
}
