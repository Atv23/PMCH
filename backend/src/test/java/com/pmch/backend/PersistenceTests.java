
package com.pmch.backend;

import com.pmch.backend.entity.Appointment;
import com.pmch.backend.repository.AppointmentRepository;

import jakarta.persistence.EntityManager;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.test.context.ActiveProfiles;

import java.time.OffsetDateTime;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class PersistenceTests {

    @Autowired
    private AppointmentRepository appointmentRepository;

    @Autowired
    private EntityManager entityManager;

    @Test
    void shouldSaveAndRetrieveAppointmentRequests() {

        String patientId = "K7M4X9P2R8D6T3W5";

        OffsetDateTime appointmentTime =
                OffsetDateTime.now().plusDays(1).withNano(0);

        Appointment firstAppointment = new Appointment(
                patientId,
                "Test",
                "Patient",
                appointmentTime,
                "DOC001"
        );

        Appointment secondAppointment = new Appointment(
                patientId,
                "Test",
                "Patient",
                appointmentTime.plusDays(7),
                "DOC002"
        );

        appointmentRepository.saveAndFlush(firstAppointment);
        appointmentRepository.saveAndFlush(secondAppointment);

        assertNotNull(firstAppointment.getAppointmentId());
        assertNotNull(secondAppointment.getAppointmentId());

        assertNotEquals(
                firstAppointment.getAppointmentId(),
                secondAppointment.getAppointmentId()
        );

        // Clear the persistence context to force database retrieval.
        entityManager.clear();

        Appointment savedFirst = appointmentRepository
                .findById(firstAppointment.getAppointmentId())
                .orElseThrow();

        Appointment savedSecond = appointmentRepository
                .findById(secondAppointment.getAppointmentId())
                .orElseThrow();

        assertEquals(patientId, savedFirst.getPatientId());
        assertEquals(patientId, savedSecond.getPatientId());

        assertEquals("Test", savedFirst.getFirstName());
        assertEquals("Patient", savedFirst.getLastName());

        assertEquals("DOC001", savedFirst.getDoctorId());
        assertEquals("DOC002", savedSecond.getDoctorId());

        assertEquals(
                appointmentTime.toInstant(),
                savedFirst.getAppointmentTime().toInstant()
        );

        assertFalse(savedFirst.isReadStatus());
        assertFalse(savedSecond.isReadStatus());

        assertNotNull(savedFirst.getCreatedAt());
        assertNotNull(savedSecond.getCreatedAt());

        assertNull(savedFirst.getPickedUpAt());
        assertNull(savedSecond.getPickedUpAt());
    }

    @Test
    void shouldRecordVendorReadTimestampOnlyOnce() {

        Appointment appointment = new Appointment(
                "K7M4X9P2R8D6T3W5",
                "Test",
                "Patient",
                OffsetDateTime.now().plusDays(1),
                "DOC001"
        );

        appointmentRepository.saveAndFlush(appointment);

        entityManager.clear();

        // Simulate the vendor marking the request as read.
        entityManager.createNativeQuery("""
                UPDATE appointment_requests
                SET read_status = TRUE
                WHERE appointment_id = :id
                """)
                .setParameter("id", appointment.getAppointmentId())
                .executeUpdate();

        entityManager.clear();

        Appointment readAppointment = appointmentRepository
                .findById(appointment.getAppointmentId())
                .orElseThrow();

        assertTrue(readAppointment.isReadStatus());
        assertNotNull(readAppointment.getPickedUpAt());

        OffsetDateTime firstPickupTime =
                readAppointment.getPickedUpAt();

        // Simulate the vendor marking the same request as read again.
        entityManager.createNativeQuery("""
                UPDATE appointment_requests
                SET read_status = TRUE
                WHERE appointment_id = :id
                """)
                .setParameter("id", appointment.getAppointmentId())
                .executeUpdate();

        entityManager.clear();

        Appointment rereadAppointment = appointmentRepository
                .findById(appointment.getAppointmentId())
                .orElseThrow();

        assertTrue(rereadAppointment.isReadStatus());

        assertEquals(
                firstPickupTime,
                rereadAppointment.getPickedUpAt()
        );
    }
}
