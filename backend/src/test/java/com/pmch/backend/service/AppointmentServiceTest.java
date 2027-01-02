package com.pmch.backend.service;

import com.pmch.backend.config.AppointmentProperties;
import com.pmch.backend.dto.AppointmentRequest;
import com.pmch.backend.entity.Appointment;
import com.pmch.backend.exception.AppointmentSlotUnavailableException;
import com.pmch.backend.exception.IdempotencyConflictException;
import com.pmch.backend.exception.InvalidAppointmentRequestException;
import com.pmch.backend.repository.AppointmentRepository;
import com.pmch.backend.repository.DoctorAvailabilityBlockRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InOrder;

import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AppointmentServiceTest {
    private AppointmentRepository repository;
    private PatientIdGenerator generator;
    private AppointmentValidator validator;
    private DoctorAvailabilityBlockRepository blocks;
    private SchedulingWriteLock lock;
    private AppointmentService service;
    private AppointmentProperties properties;

    private static final OffsetDateTime APPOINTMENT_TIME =
            OffsetDateTime.parse("2027-01-15T10:30:00+05:30");
    private static final String PATIENT_ID = "0123456789ABCDEF";

    @BeforeEach
    void setUp() {
        repository = mock(AppointmentRepository.class);
        generator = mock(PatientIdGenerator.class);
        validator = mock(AppointmentValidator.class);
        blocks = mock(DoctorAvailabilityBlockRepository.class);
        lock = mock(SchedulingWriteLock.class);
        properties = new AppointmentProperties(ZoneId.of("Asia/Kolkata"),
                LocalTime.of(10, 0), LocalTime.of(16, 0),
                LocalTime.of(11, 0), LocalTime.of(13, 0),
                15, 30, 3, 180);
        service = new AppointmentService(repository, generator,
                validator, blocks, lock, properties);
    }

    private AppointmentRequest request() {
        return new AppointmentRequest("Dummy", "Patient", "9876543210",
                APPOINTMENT_TIME, "DOC001");
    }

    private void stubPatientId() {
        when(generator.generate("Dummy", "Patient", "9876543210"))
                .thenReturn(PATIENT_ID);
    }

    @Test
    void shouldGeneratePatientIdAndSaveAppointment() {
        AppointmentRequest request = request();
        stubPatientId();
        Appointment saved = new Appointment(PATIENT_ID, "Dummy", "Patient", APPOINTMENT_TIME, "DOC001");
        when(repository.insertIdempotentAppointment(any(), anyString(), anyString(), anyString(),
                anyString(), any(), anyString(), isNull())).thenReturn(1);
        when(repository.findById(any(UUID.class))).thenReturn(Optional.of(saved));

        Appointment result = service.submitAppointment(request);
        InOrder order = inOrder(lock, validator, blocks, generator, repository);

        order.verify(lock).acquire();
        order.verify(validator).validate(request);
        order.verify(blocks).existsActiveBlockForDoctor(
                "DOC001", APPOINTMENT_TIME,
                APPOINTMENT_TIME.plusMinutes(15));
        order.verify(generator).generate("Dummy", "Patient", "9876543210");
        order.verify(repository).insertIdempotentAppointment(any(UUID.class), anyString(),
                eq(PATIENT_ID), eq("Dummy"), eq("Patient"), eq(APPOINTMENT_TIME), eq("DOC001"), isNull());
        order.verify(repository).findById(any(UUID.class));
        assertSame(saved, result);
    }

    @Test
    void shouldNotSaveAppointmentWhenMobileIsInvalid() {
        AppointmentRequest request = new AppointmentRequest("Dummy", "Patient",
                "123", APPOINTMENT_TIME, "DOC001");
        when(generator.generate("Dummy", "Patient", "123"))
                .thenThrow(new IllegalArgumentException("Invalid mobile"));
        assertThrows(InvalidAppointmentRequestException.class,
                () -> service.submitAppointment(request));
        verify(validator).validate(request);
        verify(repository, never()).save(any());
        verify(repository, never()).insertIdempotentAppointment(
                any(), anyString(), anyString(), anyString(), anyString(),
                any(), anyString(), any());
    }

    @Test
    void shouldRejectInvalidAppointmentBeforePatientIdGeneration() {
        AppointmentRequest request = new AppointmentRequest("Dummy", "Patient",
                "9876543210", APPOINTMENT_TIME, "INVALID_DOCTOR");
        doThrow(new InvalidAppointmentRequestException("Please select a valid doctor."))
                .when(validator).validate(request);
        InvalidAppointmentRequestException error = assertThrows(
                InvalidAppointmentRequestException.class,
                () -> service.submitAppointment(request));
        assertEquals("Please select a valid doctor.", error.getMessage());
        verify(validator).validate(request);
        verifyNoInteractions(generator, repository, blocks);
    }

    @Test
    void shouldNotExposePatientDataThroughRequestToString() {
        assertEquals("AppointmentRequest[REDACTED]", request().toString());
    }

    @Test
    void shouldRejectDoctorSpecificOrHospitalWideBlock() {
        when(blocks.existsActiveBlockForDoctor("DOC001", APPOINTMENT_TIME,
                APPOINTMENT_TIME.plusMinutes(15))).thenReturn(true);
        assertThrows(AppointmentSlotUnavailableException.class,
                () -> service.submitAppointment(request()));
        verifyNoInteractions(generator, repository);
    }

    @Test
    void shouldReturnOriginalIdempotentRequestWithoutRevalidatingSlot() {
        UUID key = UUID.randomUUID();
        Appointment original = new Appointment(
                PATIENT_ID, "Dummy", "Patient", APPOINTMENT_TIME, "DOC001");
        stubPatientId();
        // Original time is DB-managed; use a Mockito spy for this read-only entity getter.
        Appointment existing = spy(original);
        doReturn(APPOINTMENT_TIME).when(existing).getOriginalAppointmentTime();
        when(repository.findByIdempotencyKey(key)).thenReturn(Optional.of(existing));
        assertSame(existing, service.submitAppointment(request(), key));
        verify(lock).acquire();
        verifyNoInteractions(validator, blocks);
        verify(repository, never()).insertIdempotentAppointment(
                any(), anyString(), anyString(), anyString(), anyString(),
                any(), anyString(), any());
    }

    @Test
    void shouldRejectChangedDetailsWithReusedIdempotencyKey() {
        UUID key = UUID.randomUUID();
        Appointment existing = spy(new Appointment(
                PATIENT_ID, "SomeoneElse", "Patient", APPOINTMENT_TIME, "DOC001"));
        doReturn(APPOINTMENT_TIME).when(existing).getOriginalAppointmentTime();
        when(repository.findByIdempotencyKey(key)).thenReturn(Optional.of(existing));
        stubPatientId();
        assertThrows(IdempotencyConflictException.class,
                () -> service.submitAppointment(request(), key));
        verifyNoInteractions(validator, blocks);
    }

    @Test
    void shouldInsertIdempotentAppointmentWithApprovedFields() {
        UUID key = UUID.randomUUID();
        Appointment inserted = spy(new Appointment(
                PATIENT_ID, "Dummy", "Patient", APPOINTMENT_TIME, "DOC001"));
        doReturn(APPOINTMENT_TIME).when(inserted).getOriginalAppointmentTime();
        when(repository.findByIdempotencyKey(key))
                .thenReturn(Optional.empty());
        when(repository.findById(any(UUID.class))).thenReturn(Optional.of(inserted));
        when(repository.insertIdempotentAppointment(
                any(UUID.class), matches("[0123456789ABCDEFGHJKMNPQRSTVWXYZ]{8}"), eq(PATIENT_ID), eq("Dummy"), eq("Patient"),
                eq(APPOINTMENT_TIME), eq("DOC001"), eq(key)))
                .thenReturn(1);
        stubPatientId();
        assertSame(inserted, service.submitAppointment(request(), key));
        verify(lock).acquire();
        verify(validator).validate(request());
        verify(blocks).existsActiveBlockForDoctor(
                "DOC001", APPOINTMENT_TIME, APPOINTMENT_TIME.plusMinutes(15));
    }

    @Test
    void concurrentKeyWinnerTakesPriorityOverSlotConflict() {
        UUID key = UUID.randomUUID();
        Appointment winner = spy(new Appointment(PATIENT_ID, "Dummy", "Patient", APPOINTMENT_TIME, "DOC001"));
        doReturn(APPOINTMENT_TIME).when(winner).getOriginalAppointmentTime();
        when(repository.findByIdempotencyKey(key)).thenReturn(Optional.empty(), Optional.of(winner));
        stubPatientId();
        assertSame(winner, service.submitAppointment(request(), key));
        verify(repository, never()).existsByAppointmentReference(anyString());
    }

    @Test
    void boundedRetriesDoNotMisreportReferenceExhaustionAsAnOccupiedSlot() {
        stubPatientId();
        when(repository.existsByAppointmentReference(anyString())).thenReturn(true);
        assertThrows(IllegalStateException.class, () -> service.submitAppointment(request()));
        verify(repository, times(8)).insertIdempotentAppointment(any(), anyString(), anyString(),
                anyString(), anyString(), any(), anyString(), isNull());
        verify(lock).acquire();
    }
}
