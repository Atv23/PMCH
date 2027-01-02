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
    private static final int MAX_REFERENCE_ATTEMPTS = 8;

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

        return insert(request, patientId, null);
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

        return insert(request, patientId, idempotencyKey);
    }

    private Appointment insert(AppointmentRequest request, String patientId, UUID key) {
        // Keep one transaction and scheduling lock. ON CONFLICT DO NOTHING leaves
        // PostgreSQL usable for a fresh READ COMMITTED lookup after a conflict.
        UUID id = UUID.randomUUID();
        for (int attempt = 0; attempt < MAX_REFERENCE_ATTEMPTS; attempt++) {
            String reference = AppointmentReferenceGenerator.generate();
            int inserted = appointmentRepository.insertIdempotentAppointment(
                    id, reference, patientId, request.firstName(), request.lastName(),
                    request.appointmentTime(), request.doctorId(), key);

            if (inserted == 1) {
                return appointmentRepository.findById(id).orElseThrow(
                        () -> new IllegalStateException("Unable to retrieve submitted appointment."));
            }
            if (key != null) {
                var winner = appointmentRepository.findByIdempotencyKey(key);
                if (winner.isPresent()) {
                    return verifyMatchingRequest(winner.get(), request, patientId);
                }
            }
            if (appointmentRepository.existsByDoctorIdAndAppointmentTimeAndAppointmentCancelledTimeIsNull(
                    request.doctorId(), request.appointmentTime())) {
                throw new AppointmentSlotUnavailableException();
            }
            if (!appointmentRepository.existsByAppointmentReference(reference)) {
                throw new IllegalStateException("Unexpected appointment insertion conflict.");
            }
        }
        throw new IllegalStateException("Unable to allocate an appointment reference.");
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
