package com.pmch.backend.service;

import com.pmch.backend.config.AppointmentProperties;
import com.pmch.backend.config.DoctorCatalogue;
import com.pmch.backend.dto.AppointmentAvailabilityResponse;
import com.pmch.backend.exception.InvalidAppointmentRequestException;
import com.pmch.backend.repository.AppointmentRepository;
import com.pmch.backend.repository.DoctorAvailabilityBlockRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

@Service
public class AppointmentAvailabilityService {

    private static final DateTimeFormatter TIME_FORMAT =
            DateTimeFormatter.ofPattern("HH:mm");

    private final AppointmentRepository appointmentRepository;

    private final DoctorAvailabilityBlockRepository availabilityBlockRepository;

    private final AppointmentProperties properties;

    public AppointmentAvailabilityService(
            AppointmentRepository appointmentRepository,
            DoctorAvailabilityBlockRepository availabilityBlockRepository,
            AppointmentProperties properties) {

        this.appointmentRepository = appointmentRepository;
        this.availabilityBlockRepository = availabilityBlockRepository;
        this.properties = properties;
    }

    @Transactional(
            readOnly = true,
            isolation = Isolation.REPEATABLE_READ
    )
    public AppointmentAvailabilityResponse getAvailability(
            String doctorId,
            LocalDate date) {

        if (!DoctorCatalogue.isValidDoctorId(doctorId)) {

            throw new InvalidAppointmentRequestException(
                    "Please select a valid doctor.");
        }

        LocalDate today = LocalDate.now(properties.timezone());

        LocalDate maximumBookingDate = today.plusDays(
                properties.maximumAdvanceBookingDays());

        if (date == null
                || date.isBefore(today)
                || date.isAfter(maximumBookingDate)) {

            throw new InvalidAppointmentRequestException(
                    "Appointment date is outside the permitted booking period.");
        }

        OffsetDateTime startTime = date
                .atStartOfDay(properties.timezone())
                .toOffsetDateTime();

        OffsetDateTime endTime = date
                .plusDays(1)
                .atStartOfDay(properties.timezone())
                .toOffsetDateTime();

        List<String> bookedSlots = appointmentRepository
                .findBookedAppointmentTimes(
                        doctorId,
                        startTime,
                        endTime)
                .stream()
                .map(time -> time
                        .atZone(properties.timezone())
                        .format(TIME_FORMAT))
                .toList();

        var activeBlocks = availabilityBlockRepository
                .findActiveBlocksForDoctor(
                        doctorId,
                        startTime,
                        endTime);

        List<String> unavailableSlots = new ArrayList<>();

        LocalTime consultationStart =
                properties.consultationStartFor(date);

        LocalTime consultationEnd =
                properties.consultationEndFor(date);

        int intervalMinutes = properties.slotIntervalMinutes();

        OffsetDateTime slotStart = date
                .atTime(consultationStart)
                .atZone(properties.timezone())
                .toOffsetDateTime();

        OffsetDateTime consultationEndTime = date
                .atTime(consultationEnd)
                .atZone(properties.timezone())
                .toOffsetDateTime();

        while (!slotStart.plusMinutes(intervalMinutes)
                .isAfter(consultationEndTime)) {

            OffsetDateTime currentSlotStart = slotStart;

            OffsetDateTime slotEnd =
                    currentSlotStart.plusMinutes(intervalMinutes);

            boolean unavailable = activeBlocks.stream()
                    .anyMatch(block ->
                            block.getStartTime().isBefore(slotEnd)
                                    && block.getEndTime()
                                            .isAfter(currentSlotStart));

            if (unavailable) {

                unavailableSlots.add(
                        currentSlotStart.format(TIME_FORMAT));
            }

            slotStart = slotEnd;
        }

        return new AppointmentAvailabilityResponse(
                doctorId,
                date,
                bookedSlots,
                unavailableSlots);
    }
}