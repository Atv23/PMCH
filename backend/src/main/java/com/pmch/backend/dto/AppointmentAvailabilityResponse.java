package com.pmch.backend.dto;

import java.time.LocalDate;
import java.util.List;

public record AppointmentAvailabilityResponse(
        String doctorId,
        LocalDate date,
        List<String> bookedSlots,
        List<String> unavailableSlots
) {
}