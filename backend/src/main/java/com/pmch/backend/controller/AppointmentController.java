package com.pmch.backend.controller;

import com.pmch.backend.dto.AppointmentAvailabilityResponse;
import com.pmch.backend.dto.AppointmentRequest;
import com.pmch.backend.dto.AppointmentResponse;
import com.pmch.backend.entity.Appointment;
import com.pmch.backend.service.AppointmentAvailabilityService;
import com.pmch.backend.service.AppointmentService;

import jakarta.validation.Valid;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.UUID;

@RestController
@RequestMapping("/api/appointments")
public class AppointmentController {

    private final AppointmentService appointmentService;

    private final AppointmentAvailabilityService
            appointmentAvailabilityService;

    public AppointmentController(
            AppointmentService appointmentService,
            AppointmentAvailabilityService
                    appointmentAvailabilityService) {

        this.appointmentService = appointmentService;
        this.appointmentAvailabilityService =
                appointmentAvailabilityService;
    }

    @GetMapping("/availability")
    public ResponseEntity<AppointmentAvailabilityResponse> getAvailability(
            @RequestParam("doctorId") String doctorId,
            @RequestParam("date")
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate date) {

        AppointmentAvailabilityResponse response =
                appointmentAvailabilityService.getAvailability(
                        doctorId,
                        date
                );

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(response);
    }

    @PostMapping
    public ResponseEntity<AppointmentResponse> submitAppointment(
            @Valid @RequestBody AppointmentRequest request,
            @RequestHeader(
                    value = "Idempotency-Key",
                    required = true
            ) UUID idempotencyKey) {

        Appointment appointment =
                appointmentService.submitAppointment(
                        request,
                        idempotencyKey
                );

        AppointmentResponse response = new AppointmentResponse(
                appointment.getAppointmentReference(),
                "Appointment request submitted successfully."
        );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .cacheControl(CacheControl.noStore())
                .body(response);
    }
}