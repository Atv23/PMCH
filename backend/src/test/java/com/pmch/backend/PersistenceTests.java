package com.pmch.backend;

import com.pmch.backend.entity.Appointment;
import com.pmch.backend.repository.AppointmentRepository;
import com.pmch.backend.support.DatabaseTestSupport;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import javax.sql.DataSource;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
class PersistenceTests {

    @Autowired
    private AppointmentRepository appointmentRepository;

    @Autowired
    private DataSource dataSource;

    private final List<UUID> createdAppointmentIds =
            new ArrayList<>();

    @BeforeEach
    void verifyTestDatabase() throws SQLException {

        try (Connection connection = dataSource.getConnection()) {
            DatabaseTestSupport.verifyConnection(
                    connection,
                    "pmch_app"
            );
        }
    }

    @AfterEach
    void removeTestAppointments() throws SQLException {

        if (createdAppointmentIds.isEmpty()) {
            return;
        }

        try (Connection connection =
                     DatabaseTestSupport.openMigratorConnection();
             PreparedStatement statement =
                     connection.prepareStatement("""
                             DELETE FROM public.appointment_requests
                             WHERE appointment_id = ?
                             """)) {

            for (UUID appointmentId : createdAppointmentIds) {
                statement.setObject(1, appointmentId);
                statement.executeUpdate();
            }
        }

        createdAppointmentIds.clear();
    }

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

        firstAppointment = saveTestAppointment(firstAppointment);
        secondAppointment = saveTestAppointment(secondAppointment);

        assertNotNull(firstAppointment.getAppointmentId());
        assertNotNull(secondAppointment.getAppointmentId());

        assertNotEquals(
                firstAppointment.getAppointmentId(),
                secondAppointment.getAppointmentId()
        );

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
    void shouldRecordVendorReadTimestampOnlyOnce()
            throws SQLException {

        Appointment appointment = new Appointment(
                "K7M4X9P2R8D6T3W5",
                "Test",
                "Patient",
                OffsetDateTime.now().plusDays(1),
                "DOC001"
        );

        appointment = saveTestAppointment(appointment);

        UUID appointmentId = appointment.getAppointmentId();

        // Acknowledge through the restricted vendor interface.
        assertEquals(
                "ACKNOWLEDGED",
                acknowledgeAppointment(appointmentId)
        );

        Appointment readAppointment = appointmentRepository
                .findById(appointmentId)
                .orElseThrow();

        assertTrue(readAppointment.isReadStatus());
        assertNotNull(readAppointment.getPickedUpAt());

        OffsetDateTime firstPickupTime =
                readAppointment.getPickedUpAt();

        // Repeat acknowledgement through the same interface.
        assertEquals(
                "ALREADY_ACKNOWLEDGED",
                acknowledgeAppointment(appointmentId)
        );

        Appointment rereadAppointment = appointmentRepository
                .findById(appointmentId)
                .orElseThrow();

        assertTrue(rereadAppointment.isReadStatus());

        assertEquals(
                firstPickupTime,
                rereadAppointment.getPickedUpAt()
        );
    }

    private Appointment saveTestAppointment(
            Appointment appointment
    ) {

        Appointment saved =
                appointmentRepository.saveAndFlush(appointment);

        createdAppointmentIds.add(saved.getAppointmentId());

        return saved;
    }

    private String acknowledgeAppointment(
            UUID appointmentId
    ) throws SQLException {

        try (Connection connection =
                     DatabaseTestSupport.openVendorConnection();
             PreparedStatement statement =
                     connection.prepareStatement("""
                             SELECT vendor.acknowledge_appointment(?)
                             """)) {

            statement.setObject(1, appointmentId);

            try (ResultSet result = statement.executeQuery()) {

                assertTrue(result.next());

                return result.getString(1);
            }
        }
    }
}