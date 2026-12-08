
package com.pmch.backend.service;

import com.pmch.backend.dto.AppointmentRequest;
import com.pmch.backend.entity.Appointment;
import com.pmch.backend.exception.InvalidAppointmentRequestException;
import com.pmch.backend.repository.AppointmentRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.InOrder;

import java.time.OffsetDateTime;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AppointmentServiceTest {

    private AppointmentRepository repository;
    private PatientIdGenerator generator;
    private AppointmentValidator validator;
    private AppointmentService service;

    private static final OffsetDateTime APPOINTMENT_TIME =
            OffsetDateTime.parse(
                    "2027-01-15T10:30:00+05:30"
            );

    @BeforeEach
    void setUp() {

        repository = mock(AppointmentRepository.class);
        generator = mock(PatientIdGenerator.class);
        validator = mock(AppointmentValidator.class);

        service = new AppointmentService(
                repository,
                generator,
                validator
        );
    }

    @Test
    void shouldGeneratePatientIdAndSaveAppointment() {

        AppointmentRequest request = new AppointmentRequest(
                "Dummy",
                "Patient",
                "9876543210",
                APPOINTMENT_TIME,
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

        InOrder order = inOrder(
                validator,
                generator,
                repository
        );

        order.verify(validator).validate(request);

        order.verify(generator).generate(
                "Dummy",
                "Patient",
                "9876543210"
        );

        order.verify(repository).save(captor.capture());

        Appointment saved = captor.getValue();

        assertEquals("0123456789ABCDEF", saved.getPatientId());
        assertEquals("Dummy", saved.getFirstName());
        assertEquals("Patient", saved.getLastName());
        assertEquals(request.appointmentTime(), saved.getAppointmentTime());
        assertEquals("DOC001", saved.getDoctorId());

        assertSame(saved, result);
    }

    @Test
    void shouldNotSaveAppointmentWhenMobileIsInvalid() {

        AppointmentRequest request = new AppointmentRequest(
                "Dummy",
                "Patient",
                "123",
                APPOINTMENT_TIME,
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

        verify(validator).validate(request);
        verifyNoInteractions(repository);
    }

    @Test
    void shouldRejectInvalidAppointmentBeforePatientIdGeneration() {

        AppointmentRequest request = new AppointmentRequest(
                "Dummy",
                "Patient",
                "9876543210",
                APPOINTMENT_TIME,
                "INVALID_DOCTOR"
        );

        doThrow(new InvalidAppointmentRequestException(
                "Please select a valid doctor."
        )).when(validator).validate(request);

        InvalidAppointmentRequestException exception =
                assertThrows(
                        InvalidAppointmentRequestException.class,
                        () -> service.submitAppointment(request)
                );

        assertEquals(
                "Please select a valid doctor.",
                exception.getMessage()
        );

        verify(validator).validate(request);

        verifyNoInteractions(generator, repository);
    }

    @Test
    void shouldNotExposePatientDataThroughRequestToString() {

        AppointmentRequest request = new AppointmentRequest(
                "Dummy",
                "Patient",
                "9876543210",
                APPOINTMENT_TIME,
                "DOC001"
        );

        assertEquals(
                "AppointmentRequest[REDACTED]",
                request.toString()
        );
    }
}
