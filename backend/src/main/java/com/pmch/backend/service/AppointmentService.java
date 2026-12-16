package com.pmch.backend.service;

import com.pmch.backend.config.AppointmentProperties;
import com.pmch.backend.dto.AppointmentRequest;
import com.pmch.backend.entity.Appointment;
import com.pmch.backend.exception.AppointmentSlotUnavailableException;
import com.pmch.backend.exception.IdempotencyConflictException;
import com.pmch.backend.exception.InvalidAppointmentRequestException;
import com.pmch.backend.repository.AppointmentRepository;
import com.pmch.backend.repository.DoctorAvailabilityBlockRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;

@Service
public class AppointmentService {

    private final AppointmentRepository appointmentRepository;
    private final PatientIdGenerator patientIdGenerator;
    private final AppointmentValidator appointmentValidator;
    private final DoctorAvailabilityBlockRepository availabilityBlockRepository;
    private final SchedulingWriteLock schedulingWriteLock;
    private final AppointmentProperties properties;

    public AppointmentService(
            AppointmentRepository appointmentRepository,
            PatientIdGenerator patientIdGenerator,
            AppointmentValidator appointmentValidator,
            DoctorAvailabilityBlockRepository availabilityBlockRepository,
            SchedulingWriteLock schedulingWriteLock,
            AppointmentProperties properties) {

        this.appointmentRepository = appointmentRepository;
        this.patientIdGenerator = patientIdGenerator;
        this.appointmentValidator = appointmentValidator;
        this.availabilityBlockRepository = availabilityBlockRepository;
        this.schedulingWriteLock = schedulingWriteLock;
        this.properties = properties;
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Appointment submitAppointment(
            AppointmentRequest request) {

        schedulingWriteLock.acquire();

        appointmentValidator.validate(request);

        validateDoctorAvailability(request);

        String patientId = generatePatientId(request);

        Appointment appointment = new Appointment(
                patientId,
                request.firstName(),
                request.lastName(),
                request.appointmentTime(),
                request.doctorId());

        return appointmentRepository.save(appointment);
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Appointment submitAppointment(
            AppointmentRequest request,
            UUID idempotencyKey) {

        schedulingWriteLock.acquire();

        Optional<Appointment> existing = appointmentRepository.findByIdempotencyKey(
                idempotencyKey);

        if (existing.isPresent()) {
            return verifyMatchingRequest(
                    existing.get(),
                    request,
                    generatePatientId(request));
        }

        appointmentValidator.validate(request);

        validateDoctorAvailability(request);

        String patientId = generatePatientId(request);

        int insertedCount = appointmentRepository.insertIdempotentAppointment(
                UUID.randomUUID(),
                patientId,
                request.firstName(),
                request.lastName(),
                request.appointmentTime(),
                request.doctorId(),
                idempotencyKey);

        Optional<Appointment> submitted = appointmentRepository.findByIdempotencyKey(
                idempotencyKey);

        if (submitted.isPresent()) {

            return verifyMatchingRequest(
                    submitted.get(),
                    request,
                    patientId);
        }

        if (insertedCount == 0) {

            throw new AppointmentSlotUnavailableException();
        }

        throw new IllegalStateException(
                "Unable to retrieve submitted appointment.");
    }

    private void validateDoctorAvailability(
            AppointmentRequest request) {

        OffsetDateTime slotStart = request.appointmentTime();

        OffsetDateTime slotEnd = slotStart.plusMinutes(
                properties.slotIntervalMinutes());

        boolean blocked =
                availabilityBlockRepository.existsActiveBlockForDoctor(
                        request.doctorId(),
                        slotStart,
                        slotEnd);

        if (blocked) {
            throw new AppointmentSlotUnavailableException();
        }
    }

    private Appointment verifyMatchingRequest(
            Appointment appointment,
            AppointmentRequest request,
            String patientId) {

        boolean matches = appointment.getPatientId().equals(patientId)
                && appointment.getFirstName().equals(request.firstName())
                && appointment.getLastName().equals(request.lastName())
                && appointment.getDoctorId().equals(request.doctorId())
                && appointment.getOriginalAppointmentTime()
                        .isEqual(request.appointmentTime());

        if (!matches) {
            throw new IdempotencyConflictException();
        }

        return appointment;
    }

    private String generatePatientId(
            AppointmentRequest request) {

        try {
            return patientIdGenerator.generate(
                    request.firstName(),
                    request.lastName(),
                    request.mobileNumber());
        } catch (IllegalArgumentException exception) {
            throw new InvalidAppointmentRequestException();
        }
    }
}