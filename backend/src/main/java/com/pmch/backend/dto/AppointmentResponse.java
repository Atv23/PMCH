package com.pmch.backend.dto;

public record AppointmentResponse(String appointmentReference, String message) {
    @Override
    public String toString() {
        return "AppointmentResponse[REDACTED]";
    }
}
