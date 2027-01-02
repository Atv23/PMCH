package com.pmch.backend.controller;

import com.pmch.backend.dto.AppointmentLookupRequest;
import com.pmch.backend.dto.AppointmentManagementResponse;
import com.pmch.backend.dto.AppointmentRescheduleRequest;
import com.pmch.backend.service.AppointmentManagementService;

import jakarta.validation.Valid;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/appointments")
public class AppointmentManagementController {

    private final AppointmentManagementService managementService;

    public AppointmentManagementController(
            AppointmentManagementService managementService) {

        this.managementService = managementService;
    }

    @PostMapping("/lookup")
    public ResponseEntity<AppointmentManagementResponse> lookup(
            @Valid @RequestBody AppointmentLookupRequest request) {

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(managementService.lookup(request.appointmentReference()));
    }

    @PostMapping("/cancel")
    public ResponseEntity<AppointmentManagementResponse> cancel(
            @Valid @RequestBody AppointmentLookupRequest request) {

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(managementService.cancel(request.appointmentReference()));
    }

    @PostMapping("/reschedule")
    public ResponseEntity<AppointmentManagementResponse> reschedule(
            @Valid @RequestBody AppointmentRescheduleRequest request) {

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(managementService.reschedule(
                        request.appointmentReference(),
                        request.appointmentTime()
                ));
    }
}