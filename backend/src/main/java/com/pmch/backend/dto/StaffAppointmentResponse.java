package com.pmch.backend.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

public record StaffAppointmentResponse(

        UUID appointmentId,
        String patientId,
        String firstName,
        String lastName,
        String doctorId,
        String doctorName,
        OffsetDateTime appointmentTime,
        OffsetDateTime originalAppointmentTime,
        OffsetDateTime oldAppointmentTime,
        OffsetDateTime appointmentCancelledTime,
        String status,
        boolean readStatus,
        boolean affectedByUnavailability

) {
}