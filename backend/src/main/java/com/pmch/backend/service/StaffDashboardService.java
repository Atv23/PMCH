package com.pmch.backend.service;

import com.pmch.backend.config.AppointmentProperties;
import com.pmch.backend.config.DoctorCatalogue;
import com.pmch.backend.dto.StaffAppointmentResponse;
import com.pmch.backend.entity.Appointment;
import com.pmch.backend.entity.DoctorAvailabilityBlock;
import com.pmch.backend.repository.AppointmentRepository;
import com.pmch.backend.repository.DoctorAvailabilityBlockRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class StaffDashboardService {

    private static final Set<String> VALID_STATUSES =
            Set.of("ALL", "REQUESTED", "CANCELLED");

    private final AppointmentRepository appointmentRepository;
    private final DoctorAvailabilityBlockRepository availabilityRepository;
    private final AppointmentProperties properties;

    public StaffDashboardService(
            AppointmentRepository appointmentRepository,
            DoctorAvailabilityBlockRepository availabilityRepository,
            AppointmentProperties properties) {

        this.appointmentRepository = appointmentRepository;
        this.availabilityRepository = availabilityRepository;
        this.properties = properties;
    }

    @Transactional(
            readOnly = true,
            isolation = Isolation.REPEATABLE_READ)
    public List<StaffAppointmentResponse> getAppointments(
            LocalDate date,
            String doctorId,
            String status) {

        ZoneId timezone = properties.timezone();

        LocalDate effectiveDate = date == null
                ? LocalDate.now(timezone)
                : date;

        String doctorFilter = normalizeFilter(doctorId);
        String statusFilter = normalizeFilter(status);

        validateFilters(doctorFilter, statusFilter);

        OffsetDateTime startTime = effectiveDate
                .atStartOfDay(timezone)
                .toOffsetDateTime();

        OffsetDateTime endTime = effectiveDate
                .plusDays(1)
                .atStartOfDay(timezone)
                .toOffsetDateTime();

        List<Appointment> appointments =
                appointmentRepository.findStaffAppointments(
                        startTime,
                        endTime,
                        doctorFilter,
                        statusFilter);

        if (appointments.isEmpty()) {
            return List.of();
        }

        List<DoctorAvailabilityBlock> activeBlocks =
                availabilityRepository.findActiveBlocks(
                        startTime,
                        endTime.plusMinutes(
                                properties.slotIntervalMinutes()));

        return appointments.stream()
                .map(appointment ->
                        buildResponse(appointment, activeBlocks))
                .toList();
    }

    private StaffAppointmentResponse buildResponse(
            Appointment appointment,
            List<DoctorAvailabilityBlock> activeBlocks) {

        String doctorName = DoctorCatalogue.getDoctors()
                .stream()
                .filter(doctor ->
                        doctor.id().equals(appointment.getDoctorId()))
                .map(doctor -> doctor.name())
                .findFirst()
                .orElse(appointment.getDoctorId());

        String status = appointment.isCancelled()
                ? "CANCELLED"
                : "REQUESTED";

        return new StaffAppointmentResponse(
                appointment.getAppointmentReference(),
                appointment.getPatientId(),
                appointment.getFirstName(),
                appointment.getLastName(),
                appointment.getDoctorId(),
                doctorName,
                toHospitalTime(appointment.getAppointmentTime()),
                toHospitalTime(appointment.getOriginalAppointmentTime()),
                toHospitalTime(appointment.getOldAppointmentTime()),
                toHospitalTime(appointment.getAppointmentCancelledTime()),
                status,
                appointment.isReadStatus(),
                isAffectedByUnavailability(
                        appointment,
                        activeBlocks)
        );
    }

    private boolean isAffectedByUnavailability(
            Appointment appointment,
            List<DoctorAvailabilityBlock> activeBlocks) {

        if (appointment.isCancelled()) {
            return false;
        }

        OffsetDateTime slotStart =
                appointment.getAppointmentTime();

        OffsetDateTime slotEnd = slotStart.plusMinutes(
                properties.slotIntervalMinutes());

        return activeBlocks.stream()
                .anyMatch(block ->
                        (block.isHospitalWide()
                                || appointment.getDoctorId()
                                        .equals(block.getDoctorId()))
                        && block.getStartTime().isBefore(slotEnd)
                        && block.getEndTime().isAfter(slotStart));
    }

    private OffsetDateTime toHospitalTime(
            OffsetDateTime timestamp) {

        if (timestamp == null) {
            return null;
        }

        return timestamp
                .atZoneSameInstant(properties.timezone())
                .toOffsetDateTime();
    }

    private String normalizeFilter(String value) {

        return value == null || value.isBlank()
                ? "ALL"
                : value.strip().toUpperCase(Locale.ROOT);
    }

    private void validateFilters(
            String doctorId,
            String status) {

        if (!"ALL".equals(doctorId)
                && !DoctorCatalogue.isValidDoctorId(doctorId)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid doctor filter.");
        }

        if (!VALID_STATUSES.contains(status)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid appointment status filter.");
        }
    }
}
