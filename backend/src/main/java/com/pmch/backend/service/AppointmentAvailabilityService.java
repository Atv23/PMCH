package com.pmch.backend.service;

import com.pmch.backend.config.AppointmentProperties;
import com.pmch.backend.config.DoctorCatalogue;
import com.pmch.backend.dto.AppointmentAvailabilityResponse;
import com.pmch.backend.exception.InvalidAppointmentRequestException;
import com.pmch.backend.repository.AppointmentRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
public class AppointmentAvailabilityService {

    private static final DateTimeFormatter TIME_FORMAT = DateTimeFormatter.ofPattern("HH:mm");

    private final AppointmentRepository appointmentRepository;

    private final AppointmentProperties properties;

    public AppointmentAvailabilityService(
            AppointmentRepository appointmentRepository,
            AppointmentProperties properties) {

        this.appointmentRepository = appointmentRepository;
        this.properties = properties;
    }

    @Transactional(readOnly = true)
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

        return new AppointmentAvailabilityResponse(
                doctorId,
                date,
                bookedSlots);
    }
}