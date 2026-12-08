package com.pmch.backend.dto;

public record AppointmentSettingsResponse(

        String timezone,
        String consultationStart,
        String consultationEnd,
        int slotIntervalMinutes,
        int minimumLeadTimeMinutes,
        int maximumAdvanceBookingDays

) {
}
