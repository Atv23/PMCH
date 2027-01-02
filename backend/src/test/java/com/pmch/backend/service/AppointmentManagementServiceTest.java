package com.pmch.backend.service;

import com.pmch.backend.config.AppointmentProperties;
import com.pmch.backend.dto.AppointmentManagementResponse;
import com.pmch.backend.entity.Appointment;
import com.pmch.backend.exception.AppointmentModificationException;
import com.pmch.backend.exception.AppointmentNotFoundException;
import com.pmch.backend.exception.AppointmentSlotUnavailableException;
import com.pmch.backend.repository.AppointmentRepository;
import com.pmch.backend.repository.DoctorAvailabilityBlockRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class AppointmentManagementServiceTest {
    private AppointmentRepository appointments;
    private AppointmentValidator validator;
    private DoctorAvailabilityBlockRepository blocks;
    private SchedulingWriteLock lock;
    private AppointmentManagementService service;
    private UUID id;
    private static final String REFERENCE = "K7M4X9P2";
    private OffsetDateTime original;
    private Appointment appointment;

    @BeforeEach
    void setUp() {
        appointments = mock(AppointmentRepository.class);
        validator = mock(AppointmentValidator.class);
        blocks = mock(DoctorAvailabilityBlockRepository.class);
        lock = mock(SchedulingWriteLock.class);
        AppointmentProperties settings = new AppointmentProperties(
                ZoneId.of("Asia/Kolkata"),
                LocalTime.of(10, 0), LocalTime.of(16, 0),
                LocalTime.of(11, 0), LocalTime.of(13, 0),
                15, 30, 3, 180);
        service = new AppointmentManagementService(
                appointments, validator, settings, blocks, lock);
        id = UUID.randomUUID();
        original = OffsetDateTime.now(ZoneId.of("Asia/Kolkata"))
                .plusDays(2).withSecond(0).withNano(0);
        appointment = spy(new Appointment(
                "K7M4X9P2R8D6T3W5", "Dummy", "Patient", original, "DOC001"));
        doReturn(id).when(appointment).getAppointmentId();
        doReturn(REFERENCE).when(appointment).getAppointmentReference();
        when(appointments.findByAppointmentReference(REFERENCE)).thenReturn(Optional.of(appointment));
        when(appointments.findByReferenceForUpdate(REFERENCE)).thenReturn(Optional.of(appointment));
    }

    @Test
    void shouldLookupExistingAppointmentWithoutModifyingIt() {
        AppointmentManagementResponse result = service.lookup("k7m4-x9p2");
        assertEquals(REFERENCE, result.appointmentReference());
        assertEquals("Dummy Patient", result.patientName());
        assertEquals("DOC001", result.doctorId());
        assertEquals("Dr. Pragya Pandey", result.doctorName());
        assertEquals("Requested", result.status());
        assertTrue(result.canModify());
        verify(appointments, never()).cancelAppointment(any(), anyInt());
        verify(appointments, never()).rescheduleAppointment(any(), any(), anyInt());
    }

    @Test
    void shouldRejectUnknownAppointment() {
        String unknown = "00000000";
        assertThrows(AppointmentNotFoundException.class, () -> service.lookup(unknown));
        assertThrows(AppointmentNotFoundException.class, () -> service.cancel(unknown));
        assertThrows(AppointmentNotFoundException.class,
                () -> service.reschedule(unknown, original.plusMinutes(15)));
    }

    @Test
    void shouldCancelEligibleAppointmentAndReturnUpdatedStatus() {
        Appointment cancelled = spy(new Appointment(
                "K7M4X9P2R8D6T3W5", "Dummy", "Patient", original, "DOC001"));
        doReturn(id).when(cancelled).getAppointmentId();
        doReturn(REFERENCE).when(cancelled).getAppointmentReference();
        doReturn(true).when(cancelled).isCancelled();
        when(appointments.cancelAppointment(id, 180)).thenReturn(1);
        when(appointments.findByAppointmentReference(REFERENCE)).thenReturn(Optional.of(cancelled));
        AppointmentManagementResponse result = service.cancel(REFERENCE);
        assertEquals("Cancelled", result.status());
        assertFalse(result.canModify());
        verify(appointments).findByReferenceForUpdate(REFERENCE);
        verify(appointments).cancelAppointment(id, 180);
    }

    @Test
    void shouldKeepRepeatedCancellationIdempotent() {
        doReturn(true).when(appointment).isCancelled();
        AppointmentManagementResponse result = service.cancel(REFERENCE);
        assertEquals("Cancelled", result.status());
        verify(appointments, never()).cancelAppointment(any(), anyInt());
    }

    @Test
    void shouldRejectCancellationAfterDeadline() {
        doReturn(OffsetDateTime.now().plusMinutes(100))
                .when(appointment).getAppointmentTime();
        assertThrows(AppointmentModificationException.class, () -> service.cancel(REFERENCE));
        verify(appointments, never()).cancelAppointment(any(), anyInt());
    }

    @Test
    void shouldRejectCancellationWhenDatabaseReportsDeadlinePassed() {
        when(appointments.cancelAppointment(id, 180)).thenReturn(0);
        assertThrows(AppointmentModificationException.class, () -> service.cancel(REFERENCE));
    }

    @Test
    void shouldPreserveUnchangedRescheduleWithoutWriteOrAvailabilityLookup() {
        AppointmentManagementResponse result = service.reschedule(REFERENCE, original);
        assertEquals("Requested", result.status());
        verify(lock).acquire();
        verifyNoInteractions(validator, blocks);
        verify(appointments, never()).rescheduleAppointment(any(), any(), anyInt());
    }

    @Test
    void shouldRejectReschedulingCancelledAppointment() {
        doReturn(true).when(appointment).isCancelled();
        assertThrows(AppointmentModificationException.class,
                () -> service.reschedule(REFERENCE, original.plusMinutes(15)));
        verify(appointments, never()).rescheduleAppointment(any(), any(), anyInt());
    }

    @Test
    void shouldRejectRescheduleIntoDoctorSpecificOrHospitalWideBlock() {
        OffsetDateTime replacement = original.plusMinutes(15);
        when(blocks.existsActiveBlockForDoctor("DOC001", replacement,
                replacement.plusMinutes(15))).thenReturn(true);
        assertThrows(AppointmentSlotUnavailableException.class,
                () -> service.reschedule(REFERENCE, replacement));
        verify(lock).acquire();
        verify(validator).validateAppointmentTime(eq(replacement), any());
        verify(appointments, never()).rescheduleAppointment(any(), any(), anyInt());
    }

    @Test
    void shouldRescheduleAndReturnUpdatedDetails() {
        OffsetDateTime replacement = original.plusMinutes(15);
        Appointment moved = spy(new Appointment(
                "K7M4X9P2R8D6T3W5", "Dummy", "Patient", replacement, "DOC001"));
        doReturn(id).when(moved).getAppointmentId();
        doReturn(REFERENCE).when(moved).getAppointmentReference();
        when(appointments.rescheduleAppointment(id, replacement, 180)).thenReturn(1);
        when(appointments.findByAppointmentReference(REFERENCE)).thenReturn(Optional.of(moved));
        AppointmentManagementResponse result = service.reschedule(REFERENCE, replacement);
        assertEquals(replacement.toInstant(), result.appointmentTime().toInstant());
        verify(lock).acquire();
        verify(validator).validateAppointmentTime(eq(replacement), any());
        verify(blocks).existsActiveBlockForDoctor("DOC001", replacement,
                replacement.plusMinutes(15));
        verify(appointments).rescheduleAppointment(id, replacement, 180);
    }

    @Test
    void shouldRejectRescheduleWhenDatabaseRejectsModification() {
        OffsetDateTime replacement = original.plusMinutes(15);
        when(appointments.rescheduleAppointment(id, replacement, 180)).thenReturn(0);
        assertThrows(AppointmentModificationException.class,
                () -> service.reschedule(REFERENCE, replacement));
    }

    @Test
    void shouldRequireNewTimeInsideBookingRules() {
        OffsetDateTime replacement = original.plusMinutes(15);
        doThrow(new com.pmch.backend.exception.InvalidAppointmentRequestException())
                .when(validator).validateAppointmentTime(eq(replacement), any());
        assertThrows(com.pmch.backend.exception.InvalidAppointmentRequestException.class,
                () -> service.reschedule(REFERENCE, replacement));
        verifyNoInteractions(blocks);
        verify(appointments, never()).rescheduleAppointment(any(), any(), anyInt());
    }
}
