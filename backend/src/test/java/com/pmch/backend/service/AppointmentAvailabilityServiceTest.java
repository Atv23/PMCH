package com.pmch.backend.service;

import com.pmch.backend.config.AppointmentProperties;
import com.pmch.backend.dto.AppointmentAvailabilityResponse;
import com.pmch.backend.entity.DoctorAvailabilityBlock;
import com.pmch.backend.exception.InvalidAppointmentRequestException;
import com.pmch.backend.repository.AppointmentRepository;
import com.pmch.backend.repository.DoctorAvailabilityBlockRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class AppointmentAvailabilityServiceTest {
    private AppointmentRepository appointments;
    private DoctorAvailabilityBlockRepository blocks;
    private AppointmentAvailabilityService service;
    private AppointmentProperties settings;

    @BeforeEach
    void setUp() {
        appointments = mock(AppointmentRepository.class);
        blocks = mock(DoctorAvailabilityBlockRepository.class);
        settings = new AppointmentProperties(
                ZoneId.of("Asia/Kolkata"),
                LocalTime.of(10, 0), LocalTime.of(16, 0),
                LocalTime.of(11, 0), LocalTime.of(13, 0),
                15, 30, 3, 180);
        service = new AppointmentAvailabilityService(appointments, blocks, settings);
    }

    private LocalDate availableDate() {
        LocalDate date = LocalDate.now(settings.timezone()).plusDays(1);
        return date.getDayOfWeek().getValue() == 7 ? date.plusDays(1) : date;
    }

    private OffsetDateTime at(LocalDate date, int hour, int minute) {
        return date.atTime(hour, minute).atZone(settings.timezone())
                .toOffsetDateTime();
    }

    @Test
    void shouldReturnDoctorSpecificBookedSlots() {
        LocalDate date = availableDate();
        when(appointments.findBookedAppointmentTimes(eq("DOC001"), any(), any()))
                .thenReturn(List.of(at(date, 10, 15).toInstant()));
        AppointmentAvailabilityResponse result = service.getAvailability("DOC001", date);
        assertEquals("DOC001", result.doctorId());
        assertEquals(date, result.date());
        assertEquals(List.of("10:15"), result.bookedSlots());
        assertEquals(List.of(), result.unavailableSlots());
    }

    @Test
    void shouldReturnUnavailableSlotsForDoctorSpecificBlock() {
        LocalDate date = availableDate();
        DoctorAvailabilityBlock block = new DoctorAvailabilityBlock(
                "DOC001", at(date, 10, 10), at(date, 10, 35),
                "Dummy test block", "doctor");
        when(blocks.findActiveBlocksForDoctor(eq("DOC001"), any(), any()))
                .thenReturn(List.of(block));
        AppointmentAvailabilityResponse result = service.getAvailability("DOC001", date);
        assertEquals(List.of("10:00", "10:15", "10:30"),
                result.unavailableSlots());
        assertTrue(result.bookedSlots().isEmpty());
    }

    @Test
    void shouldReturnHospitalWideUnavailableSlots() {
        LocalDate date = availableDate();
        DoctorAvailabilityBlock hospital = new DoctorAvailabilityBlock(
                null, at(date, 10, 0), at(date, 10, 30),
                "Dummy hospital closure", "doctor");
        when(blocks.findActiveBlocksForDoctor(eq("DOC002"), any(), any()))
                .thenReturn(List.of(hospital));
        AppointmentAvailabilityResponse result = service.getAvailability("DOC002", date);
        assertEquals(List.of("10:00", "10:15"), result.unavailableSlots());
    }

    @Test
    void shouldPreserveBothBookedAndUnavailableStatusForOverlap() {
        LocalDate date = availableDate();
        when(appointments.findBookedAppointmentTimes(eq("DOC001"), any(), any()))
                .thenReturn(List.of(at(date, 10, 15).toInstant()));
        when(blocks.findActiveBlocksForDoctor(eq("DOC001"), any(), any()))
                .thenReturn(List.of(new DoctorAvailabilityBlock(
                        null, at(date, 10, 0), at(date, 10, 30),
                        "Dummy closure", "doctor")));
        AppointmentAvailabilityResponse result = service.getAvailability("DOC001", date);
        assertEquals(List.of("10:15"), result.bookedSlots());
        assertEquals(List.of("10:00", "10:15"), result.unavailableSlots());
    }

    @Test
    void shouldRespectSundayConsultationHours() {
        // A seven-day test window guarantees a Sunday can be selected,
        // while the default three-day window is tested separately.
        AppointmentProperties sundaySettings = new AppointmentProperties(
                ZoneId.of("Asia/Kolkata"),
                LocalTime.of(10, 0), LocalTime.of(16, 0),
                LocalTime.of(11, 0), LocalTime.of(13, 0),
                15, 30, 7, 180);
        AppointmentAvailabilityService sundayService =
                new AppointmentAvailabilityService(
                        appointments, blocks, sundaySettings);
        LocalDate date = LocalDate.now(sundaySettings.timezone()).plusDays(1);
        while (date.getDayOfWeek().getValue() != 7) {
            date = date.plusDays(1);
        }
        when(blocks.findActiveBlocksForDoctor(eq("DOC001"), any(), any()))
                .thenReturn(List.of(new DoctorAvailabilityBlock(
                        null, at(date, 11, 0), at(date, 13, 0),
                        "Dummy Sunday closure", "doctor")));
        AppointmentAvailabilityResponse result =
                sundayService.getAvailability("DOC001", date);
        assertEquals(8, result.unavailableSlots().size());
        assertEquals("11:00", result.unavailableSlots().getFirst());
        assertEquals("12:45", result.unavailableSlots().getLast());
    }

    @Test
    void shouldRejectUnknownDoctorBeforeDatabaseAccess() {
        assertThrows(InvalidAppointmentRequestException.class,
                () -> service.getAvailability("UNKNOWN", availableDate()));
        verifyNoInteractions(appointments, blocks);
    }

    @Test
    void shouldRejectPastDateBeforeDatabaseAccess() {
        assertThrows(InvalidAppointmentRequestException.class,
                () -> service.getAvailability("DOC001",
                        LocalDate.now(settings.timezone()).minusDays(1)));
        verifyNoInteractions(appointments, blocks);
    }

    @Test
    void shouldRejectDateOutsideThreeDayWindow() {
        assertThrows(InvalidAppointmentRequestException.class,
                () -> service.getAvailability("DOC001",
                        LocalDate.now(settings.timezone()).plusDays(4)));
        verifyNoInteractions(appointments, blocks);
    }

    @Test
    void shouldReturnEmptyListsWhenNoSlotsAreBlockedOrBooked() {
        AppointmentAvailabilityResponse result =
                service.getAvailability("DOC002", availableDate());
        assertTrue(result.bookedSlots().isEmpty());
        assertTrue(result.unavailableSlots().isEmpty());
    }
}
