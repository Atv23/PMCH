package com.pmch.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;

public record AppointmentRequest(

        @NotBlank(message = "First name is required.")
        @Size(max = 100)
        String firstName,

        @NotBlank(message = "Last name is required.")
        @Size(max = 100)
        String lastName,

        @NotBlank(message = "Mobile number is required.")
        @Size(max = 32)
        String mobileNumber,

        @NotNull(message = "Appointment time is required.")
        OffsetDateTime appointmentTime,

        @NotBlank(message = "Doctor ID is required.")
        @Size(max = 100)
        String doctorId

) {

    @Override
    public String toString() {
        return "AppointmentRequest[REDACTED]";
    }
}