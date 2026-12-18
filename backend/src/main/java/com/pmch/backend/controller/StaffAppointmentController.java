package com.pmch.backend.controller;

import com.pmch.backend.dto.StaffAppointmentResponse;
import com.pmch.backend.service.StaffDashboardService;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/staff/appointments")
public class StaffAppointmentController {

    private final StaffDashboardService dashboardService;

    public StaffAppointmentController(
            StaffDashboardService dashboardService) {

        this.dashboardService = dashboardService;
    }

    @GetMapping
    public ResponseEntity<List<StaffAppointmentResponse>> getAppointments(

            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate date,

            @RequestParam(required = false)
            String doctorId,

            @RequestParam(required = false)
            String status) {

        List<StaffAppointmentResponse> appointments =
                dashboardService.getAppointments(
                        date,
                        doctorId,
                        status);

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(appointments);
    }
}