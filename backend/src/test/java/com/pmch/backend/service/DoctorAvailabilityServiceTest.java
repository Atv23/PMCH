package com.pmch.backend.service;

import com.pmch.backend.entity.DoctorAvailabilityBlock;
import com.pmch.backend.repository.DoctorAvailabilityBlockRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.lang.reflect.Field;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class DoctorAvailabilityServiceTest {
    private DoctorAvailabilityBlockRepository repository;
    private SchedulingWriteLock lock;
    private EntityManager manager;
    private DoctorAvailabilityService service;
    private OffsetDateTime start;
    private OffsetDateTime end;

    @BeforeEach
    void setUp() throws Exception {
        repository = mock(DoctorAvailabilityBlockRepository.class);
        lock = mock(SchedulingWriteLock.class);
        manager = mock(EntityManager.class);
        service = new DoctorAvailabilityService(repository, lock);
        Field field = DoctorAvailabilityService.class.getDeclaredField("entityManager");
        field.setAccessible(true);
        field.set(service, manager);
        start = OffsetDateTime.parse("2027-01-17T11:00:00+05:30");
        end = start.plusHours(2);
    }

    @Test
    void doctorCanCreateDoctorSpecificBlockWithNormalizedReason() {
        when(repository.save(any(DoctorAvailabilityBlock.class)))
                .thenAnswer(call -> call.getArgument(0));
        DoctorAvailabilityBlock result = service.createBlock(
                "DOC001", start, end, "  Dummy reason  ", "doctor");
        assertEquals("DOC001", result.getDoctorId());
        assertEquals(start, result.getStartTime());
        assertEquals(end, result.getEndTime());
        assertEquals("Dummy reason", result.getReason());
        assertEquals("doctor", result.getCreatedBy());
        verify(lock).acquire();
        verify(manager).flush();
        verify(manager).refresh(result);
    }

    @Test
    void doctorCanCreateHospitalWideBlock() {
        when(repository.save(any(DoctorAvailabilityBlock.class)))
                .thenAnswer(call -> call.getArgument(0));
        DoctorAvailabilityBlock result = service.createBlock(
                null, start, end, null, "doctor");
        assertTrue(result.isHospitalWide());
        assertNull(result.getReason());
    }

    @Test
    void receptionCannotCreateOrRemoveBlocks() {
        assertEquals(HttpStatus.FORBIDDEN, assertThrows(
                ResponseStatusException.class,
                () -> service.createBlock("DOC001", start, end, null, "reception"))
                .getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, assertThrows(
                ResponseStatusException.class,
                () -> service.removeBlock(UUID.randomUUID(), "reception"))
                .getStatusCode());
        verifyNoInteractions(repository, lock);
    }

    @Test
    void rejectsUnknownDoctorAndInvalidTimeRange() {
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> service.createBlock("UNKNOWN", start, end, null, "doctor"))
                .getStatusCode());
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> service.createBlock("DOC001", end, start, null, "doctor"))
                .getStatusCode());
        verifyNoInteractions(repository, lock);
    }

    @Test
    void rejectsReasonOverFiveHundredCharacters() {
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> service.createBlock("DOC001", start, end,
                        "X".repeat(501), "doctor"))
                .getStatusCode());
        verifyNoInteractions(repository, lock);
    }

    @Test
    void doctorCanRemoveBlockOnce() {
        UUID id = UUID.randomUUID();
        DoctorAvailabilityBlock block = new DoctorAvailabilityBlock(
                null, start, end, "Dummy", "doctor");
        when(repository.findById(id)).thenReturn(Optional.of(block));
        when(repository.removeBlock(id, "doctor")).thenReturn(1);
        assertDoesNotThrow(() -> service.removeBlock(id, "doctor"));
        verify(lock).acquire();
        verify(repository).removeBlock(id, "doctor");
    }

    @Test
    void repeatedRemovalPreservesFirstRemovalAudit() {
        UUID id = UUID.randomUUID();
        DoctorAvailabilityBlock block = spy(new DoctorAvailabilityBlock(
                null, start, end, "Dummy", "doctor"));
        doReturn(false).when(block).isActive();
        when(repository.findById(id)).thenReturn(Optional.of(block));
        assertDoesNotThrow(() -> service.removeBlock(id, "doctor"));
        verify(repository, never()).removeBlock(any(), anyString());
    }

    @Test
    void missingAvailabilityBlockCannotBeRemoved() {
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(
                ResponseStatusException.class,
                () -> service.removeBlock(UUID.randomUUID(), "doctor"))
                .getStatusCode());
        verify(repository, never()).removeBlock(any(), anyString());
    }

    @Test
    void removalConflictIsNotReportedAsSuccess() {
        UUID id = UUID.randomUUID();
        when(repository.findById(id)).thenReturn(Optional.of(
                new DoctorAvailabilityBlock(null, start, end, null, "doctor")));
        when(repository.removeBlock(id, "doctor")).thenReturn(0);
        assertEquals(HttpStatus.CONFLICT, assertThrows(
                ResponseStatusException.class,
                () -> service.removeBlock(id, "doctor"))
                .getStatusCode());
    }

    @Test
    void activeBlockReadsValidateDateOrder() {
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> service.getActiveBlocks(end, start))
                .getStatusCode());
        when(repository.findActiveBlocks(start, end)).thenReturn(List.of(
                new DoctorAvailabilityBlock(null, start, end, null, "doctor")));
        assertEquals(1, service.getActiveBlocks(start, end).size());
    }
}
