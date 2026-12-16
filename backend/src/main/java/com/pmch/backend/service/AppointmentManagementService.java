package com.pmch.backend.service;

import com.pmch.backend.config.AppointmentProperties;
import com.pmch.backend.config.DoctorCatalogue;
import com.pmch.backend.dto.AppointmentManagementResponse;
import com.pmch.backend.dto.DoctorResponse;
import com.pmch.backend.entity.Appointment;
import com.pmch.backend.exception.AppointmentModificationException;
import com.pmch.backend.exception.AppointmentNotFoundException;
import com.pmch.backend.exception.AppointmentSlotUnavailableException;
import com.pmch.backend.repository.AppointmentRepository;
import com.pmch.backend.repository.DoctorAvailabilityBlockRepository;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.sql.SQLException;
import java.time.Clock;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.UUID;

@Service
public class AppointmentManagementService {

    private final AppointmentRepository appointmentRepository;
    private final AppointmentValidator appointmentValidator;
    private final AppointmentProperties properties;
    private final DoctorAvailabilityBlockRepository availabilityBlockRepository;
    private final SchedulingWriteLock schedulingWriteLock;

    public AppointmentManagementService(
            AppointmentRepository appointmentRepository,
            AppointmentValidator appointmentValidator,
            AppointmentProperties properties,
            DoctorAvailabilityBlockRepository availabilityBlockRepository,
            SchedulingWriteLock schedulingWriteLock) {

        this.appointmentRepository = appointmentRepository;
        this.appointmentValidator = appointmentValidator;
        this.properties = properties;
        this.availabilityBlockRepository = availabilityBlockRepository;
        this.schedulingWriteLock = schedulingWriteLock;
    }

    @Transactional(readOnly = true)
    public AppointmentManagementResponse lookup(UUID appointmentId) {

        Appointment appointment = findAppointment(appointmentId);

        return buildResponse(appointment);
    }

    @Transactional
    public AppointmentManagementResponse cancel(UUID appointmentId) {

        Appointment appointment = findLockedAppointment(appointmentId);

        // Repeated cancellation requests return the existing result.
        if (appointment.isCancelled()) {
            return buildResponse(appointment);
        }

        validateModificationAllowed(appointment);

        int updatedCount = appointmentRepository.cancelAppointment(
                appointmentId,
                properties.minimumModificationLeadTimeMinutes()
        );

        if (updatedCount != 1) {
            throw new AppointmentModificationException(
                    "This appointment can no longer be cancelled."
            );
        }

        return buildResponse(findAppointment(appointmentId));
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public AppointmentManagementResponse reschedule(
            UUID appointmentId,
            OffsetDateTime newAppointmentTime) {

        schedulingWriteLock.acquire();

        Appointment appointment = findLockedAppointment(appointmentId);

        if (appointment.isCancelled()) {
            throw new AppointmentModificationException(
                    "A cancelled appointment cannot be rescheduled."
            );
        }

        // Do not reset vendor status or history for an unchanged time.
        if (appointment.getAppointmentTime().isEqual(newAppointmentTime)) {
            return buildResponse(appointment);
        }

        validateModificationAllowed(appointment);

        appointmentValidator.validateAppointmentTime(
                newAppointmentTime,
                Clock.systemUTC()
        );

        validateDoctorAvailability(
                appointment.getDoctorId(),
                newAppointmentTime
        );

        try {
            int updatedCount = appointmentRepository.rescheduleAppointment(
                    appointmentId,
                    newAppointmentTime,
                    properties.minimumModificationLeadTimeMinutes()
            );

            if (updatedCount != 1) {
                throw new AppointmentModificationException(
                        "This appointment can no longer be rescheduled."
                );
            }

        } catch (DataIntegrityViolationException exception) {

            if (isUniqueConstraintViolation(exception)) {
                throw new AppointmentSlotUnavailableException();
            }

            throw exception;
        }

        return buildResponse(findAppointment(appointmentId));
    }

    private void validateDoctorAvailability(
            String doctorId,
            OffsetDateTime slotStart) {

        OffsetDateTime slotEnd = slotStart.plusMinutes(
                properties.slotIntervalMinutes()
        );

        boolean blocked =
                availabilityBlockRepository.existsActiveBlockForDoctor(
                        doctorId,
                        slotStart,
                        slotEnd
                );

        if (blocked) {
            throw new AppointmentSlotUnavailableException();
        }
    }

    private Appointment findAppointment(UUID appointmentId) {

        return appointmentRepository.findById(appointmentId)
                .orElseThrow(AppointmentNotFoundException::new);
    }

    private Appointment findLockedAppointment(UUID appointmentId) {

        return appointmentRepository.findByIdForUpdate(appointmentId)
                .orElseThrow(AppointmentNotFoundException::new);
    }

    private OffsetDateTime getModificationDeadline(
            Appointment appointment) {

        return appointment.getAppointmentTime().minusMinutes(
                properties.minimumModificationLeadTimeMinutes()
        );
    }

    private boolean canModify(Appointment appointment) {

        return !appointment.isCancelled()
                && !Instant.now().isAfter(
                        getModificationDeadline(appointment).toInstant()
                );
    }

    private void validateModificationAllowed(
            Appointment appointment) {

        if (appointment.isCancelled()) {
            throw new AppointmentModificationException(
                    "This appointment has already been cancelled."
            );
        }

        if (!canModify(appointment)) {
            throw new AppointmentModificationException(
                    "The deadline for modifying this appointment has passed."
            );
        }
    }

    private boolean isUniqueConstraintViolation(Throwable exception) {

        Throwable cause = exception;

        while (cause != null) {

            if (cause instanceof SQLException sqlException
                    && "23505".equals(sqlException.getSQLState())) {

                return true;
            }

            cause = cause.getCause();
        }

        return false;
    }

    private AppointmentManagementResponse buildResponse(
            Appointment appointment) {

        DoctorResponse doctor = DoctorCatalogue.getDoctors()
                .stream()
                .filter(item -> item.id().equals(appointment.getDoctorId()))
                .findFirst()
                .orElseThrow(() -> new IllegalStateException(
                        "Appointment doctor is unavailable in the catalogue."
                ));

        OffsetDateTime hospitalAppointmentTime =
                appointment.getAppointmentTime()
                        .atZoneSameInstant(properties.timezone())
                        .toOffsetDateTime();

        OffsetDateTime hospitalModificationDeadline =
                getModificationDeadline(appointment)
                        .atZoneSameInstant(properties.timezone())
                        .toOffsetDateTime();

        return new AppointmentManagementResponse(
                appointment.getAppointmentId(),
                appointment.getFirstName() + " " + appointment.getLastName(),
                doctor.id(),
                doctor.name(),
                doctor.specialization(),
                hospitalAppointmentTime,
                appointment.isCancelled() ? "Cancelled" : "Requested",
                canModify(appointment),
                hospitalModificationDeadline
        );
    }
}