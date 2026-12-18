package com.pmch.backend.controller;

import com.pmch.backend.config.AppointmentProperties;
import com.pmch.backend.dto.AvailabilityBlockRequest;
import com.pmch.backend.dto.AvailabilityBlockResponse;
import com.pmch.backend.entity.DoctorAvailabilityBlock;
import com.pmch.backend.service.DoctorAvailabilityService;

import jakarta.validation.Valid;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/staff/availability")
public class StaffAvailabilityController {

    private final DoctorAvailabilityService availabilityService;
    private final AppointmentProperties properties;

    public StaffAvailabilityController(
            DoctorAvailabilityService availabilityService,
            AppointmentProperties properties) {

        this.availabilityService = availabilityService;
        this.properties = properties;
    }

    @GetMapping
    public ResponseEntity<List<AvailabilityBlockResponse>> getAvailability(

            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate startDate,

            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate endDate) {

        ZoneId timezone = properties.timezone();

        LocalDate effectiveStartDate = startDate == null
                ? LocalDate.now(timezone)
                : startDate;

        LocalDate effectiveEndDate = endDate == null
                ? effectiveStartDate
                : endDate;

        if (effectiveEndDate.isBefore(effectiveStartDate)) {

            return ResponseEntity.badRequest()
                    .cacheControl(CacheControl.noStore())
                    .build();
        }

        OffsetDateTime startTime = effectiveStartDate
                .atStartOfDay(timezone)
                .toOffsetDateTime();

        OffsetDateTime endTime = effectiveEndDate
                .plusDays(1)
                .atStartOfDay(timezone)
                .toOffsetDateTime();

        List<AvailabilityBlockResponse> response =
                availabilityService
                        .getActiveBlocks(startTime, endTime)
                        .stream()
                        .map(block ->
                                AvailabilityBlockResponse.from(
                                        block,
                                        timezone))
                        .toList();

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(response);
    }

    @PostMapping
    public ResponseEntity<AvailabilityBlockResponse> createBlock(
            @Valid @RequestBody AvailabilityBlockRequest request,
            Principal principal) {

        DoctorAvailabilityBlock block =
                availabilityService.createBlock(
                        request.doctorId(),
                        request.startTime(),
                        request.endTime(),
                        request.reason(),
                        principal.getName());

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .cacheControl(CacheControl.noStore())
                .body(AvailabilityBlockResponse.from(
                        block,
                        properties.timezone()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> removeBlock(
            @PathVariable UUID id,
            Principal principal) {

        availabilityService.removeBlock(
                id,
                principal.getName());

        return ResponseEntity.noContent()
                .cacheControl(CacheControl.noStore())
                .build();
    }
}