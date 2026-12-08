package com.pmch.backend.controller;

import com.pmch.backend.dto.AppointmentRequest;
import com.pmch.backend.dto.AppointmentResponse;
import com.pmch.backend.entity.Appointment;
import com.pmch.backend.service.AppointmentService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/appointments")
public class AppointmentController {

    private final AppointmentService appointmentService;

    public AppointmentController(
            AppointmentService appointmentService) {

        this.appointmentService = appointmentService;
    }

    @PostMapping
    public ResponseEntity<AppointmentResponse> submitAppointment(
            @Valid @RequestBody AppointmentRequest request) {

        Appointment appointment =
                appointmentService.submitAppointment(request);

        AppointmentResponse response = new AppointmentResponse(
                appointment.getAppointmentId(),
                "Appointment request submitted successfully."
        );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }
}