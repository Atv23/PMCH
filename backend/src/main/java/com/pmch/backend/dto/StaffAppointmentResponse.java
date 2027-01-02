package com.pmch.backend.dto;

import java.time.OffsetDateTime;

public record StaffAppointmentResponse(

        String appointmentReference,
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
