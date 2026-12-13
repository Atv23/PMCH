package com.pmch.backend.controller;

import com.pmch.backend.config.AppointmentProperties;
import com.pmch.backend.config.DoctorCatalogue;
import com.pmch.backend.dto.AppointmentSettingsResponse;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.format.DateTimeFormatter;

@RestController
@RequestMapping("/api/appointments/settings")
public class AppointmentSettingsController {

    private static final DateTimeFormatter TIME_FORMAT = DateTimeFormatter.ofPattern("HH:mm");

    private final AppointmentProperties properties;

    public AppointmentSettingsController(
            AppointmentProperties properties) {

        this.properties = properties;
    }

    @GetMapping
    public ResponseEntity<AppointmentSettingsResponse> getSettings() {

        AppointmentSettingsResponse response = new AppointmentSettingsResponse(
                properties.timezone().getId(),
                properties.consultationStart().format(TIME_FORMAT),
                properties.consultationEnd().format(TIME_FORMAT),
                properties.sundayConsultationStart().format(TIME_FORMAT),
                properties.sundayConsultationEnd().format(TIME_FORMAT),
                properties.slotIntervalMinutes(),
                properties.minimumLeadTimeMinutes(),
                properties.maximumAdvanceBookingDays(),
                DoctorCatalogue.getDoctors());

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(response);
    }
}