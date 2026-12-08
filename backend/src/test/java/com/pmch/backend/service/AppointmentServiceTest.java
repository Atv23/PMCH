package com.pmch.backend.service;

import com.pmch.backend.dto.AppointmentRequest;
import com.pmch.backend.entity.Appointment;
import com.pmch.backend.exception.InvalidAppointmentRequestException;
import com.pmch.backend.repository.AppointmentRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.time.OffsetDateTime;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AppointmentServiceTest {

    private AppointmentRepository repository;
    private PatientIdGenerator generator;
    private AppointmentService service;

    @BeforeEach
    void setUp() {

        repository = mock(AppointmentRepository.class);
        generator = mock(PatientIdGenerator.class);

        service = new AppointmentService(
                repository,
                generator
        );
    }

    @Test
    void shouldGeneratePatientIdAndSaveAppointment() {

        AppointmentRequest request = new AppointmentRequest(
                "Dummy",
                "Patient",
                "9876543210",
                OffsetDateTime.now().plusDays(1),
                "DOC001"
        );

        when(generator.generate(
                "Dummy",
                "Patient",
                "9876543210"
        )).thenReturn("0123456789ABCDEF");

        when(repository.save(any(Appointment.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        Appointment result = service.submitAppointment(request);

        ArgumentCaptor<Appointment> captor =
                ArgumentCaptor.forClass(Appointment.class);

        verify(repository).save(captor.capture());

        Appointment saved = captor.getValue();

        assertEquals("0123456789ABCDEF", saved.getPatientId());
        assertEquals("Dummy", saved.getFirstName());
        assertEquals("Patient", saved.getLastName());
        assertEquals(request.appointmentTime(), saved.getAppointmentTime());
        assertEquals("DOC001", saved.getDoctorId());

        assertSame(saved, result);

        verify(generator).generate(
                "Dummy",
                "Patient",
                "9876543210"
        );
    }

    @Test
    void shouldNotSaveAppointmentWhenMobileIsInvalid() {

        AppointmentRequest request = new AppointmentRequest(
                "Dummy",
                "Patient",
                "123",
                OffsetDateTime.now().plusDays(1),
                "DOC001"
        );

        when(generator.generate(
                "Dummy",
                "Patient",
                "123"
        )).thenThrow(new IllegalArgumentException(
                "Invalid Indian mobile number."
        ));

        assertThrows(
                InvalidAppointmentRequestException.class,
                () -> service.submitAppointment(request)
        );

        verifyNoInteractions(repository);
    }

    @Test
    void shouldNotExposePatientDataThroughRequestToString() {

        AppointmentRequest request = new AppointmentRequest(
                "Dummy",
                "Patient",
                "9876543210",
                OffsetDateTime.now().plusDays(1),
                "DOC001"
        );

        assertEquals(
                "AppointmentRequest[REDACTED]",
                request.toString()
        );
    }
}