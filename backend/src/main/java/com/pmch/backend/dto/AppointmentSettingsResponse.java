package com.pmch.backend.dto;

import java.util.List;

public record AppointmentSettingsResponse(

        String timezone,
        String consultationStart,
        String consultationEnd,
        int slotIntervalMinutes,
        int minimumLeadTimeMinutes,
        int maximumAdvanceBookingDays,
        List<DoctorResponse> doctors

) {
}