package com.pmch.backend;

import com.pmch.backend.entity.Appointment;
import com.pmch.backend.repository.AppointmentRepository;
import com.pmch.backend.service.AppointmentCleanupService;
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
import java.sql.SQLException;
import java.sql.Statement;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(properties = "pmch.cleanup.retention-hours=12")
@ActiveProfiles("test")
class AppointmentCleanupTests {

    @Autowired
    private AppointmentRepository appointmentRepository;

    @Autowired
    private AppointmentCleanupService cleanupService;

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
    void shouldDeleteOnlyExpiredReadAppointments()
            throws SQLException {

        UUID unread = createAppointment();
        UUID recentlyRead = createAppointment();
        UUID expired = createAppointment();
        UUID exactBoundary = createAppointment();

        setPickupAge(recentlyRead, 11);
        setPickupAge(expired, 13);
        setPickupAge(exactBoundary, 12);

        cleanupService.cleanupExpiredAppointments();

        assertTrue(appointmentRepository.existsById(unread));

        assertTrue(
                appointmentRepository.existsById(recentlyRead)
        );

        assertFalse(
                appointmentRepository.existsById(expired)
        );

        assertFalse(
                appointmentRepository.existsById(exactBoundary)
        );
    }

    @Test
    void shouldRespectConfiguredRetentionPeriod()
            throws SQLException {

        UUID first = createAppointment();
        UUID second = createAppointment();

        setPickupAge(first, 13);
        setPickupAge(second, 25);

        int deletedCount =
                appointmentRepository.deleteExpiredReadAppointments(24);

        assertEquals(1, deletedCount);

        assertTrue(appointmentRepository.existsById(first));
        assertFalse(appointmentRepository.existsById(second));
    }

    @Test
    void shouldRetainUnreadAppointmentsRegardlessOfAge()
            throws SQLException {

        UUID unread = createAppointment();

        try (Connection connection =
                     DatabaseTestSupport.openMigratorConnection();
             PreparedStatement statement =
                     connection.prepareStatement("""
                             UPDATE public.appointment_requests
                             SET created_at =
                                 CURRENT_TIMESTAMP - INTERVAL '30 days'
                             WHERE appointment_id = ?
                             """)) {

            statement.setObject(1, unread);

            assertEquals(1, statement.executeUpdate());
        }

        cleanupService.cleanupExpiredAppointments();

        assertTrue(appointmentRepository.existsById(unread));
    }

    private UUID createAppointment() {

        Appointment appointment = new Appointment(
                "K7M4X9P2R8D6T3W5",
                "Test",
                "Patient",
                OffsetDateTime.now().plusDays(1),
                "DOC001"
        );

        Appointment saved =
                appointmentRepository.saveAndFlush(appointment);

        UUID appointmentId = saved.getAppointmentId();

        createdAppointmentIds.add(appointmentId);

        return appointmentId;
    }

    private void setPickupAge(
            UUID appointmentId,
            int hours
    ) throws SQLException {

        try (Connection connection =
                     DatabaseTestSupport.openMigratorConnection()) {

            connection.setAutoCommit(false);

            try {
                try (Statement statement =
                             connection.createStatement()) {

                    statement.execute("""
                            ALTER TABLE public.appointment_requests
                            DISABLE TRIGGER trg_appointment_pickup_time
                            """);
                }

                try (PreparedStatement statement =
                             connection.prepareStatement("""
                                     UPDATE public.appointment_requests
                                     SET read_status = TRUE,
                                         picked_up_at = CURRENT_TIMESTAMP
                                             - (? * INTERVAL '1 hour')
                                     WHERE appointment_id = ?
                                     """)) {

                    statement.setInt(1, hours);
                    statement.setObject(2, appointmentId);

                    assertEquals(1, statement.executeUpdate());
                }

                try (Statement statement =
                             connection.createStatement()) {

                    statement.execute("""
                            ALTER TABLE public.appointment_requests
                            ENABLE TRIGGER trg_appointment_pickup_time
                            """);
                }

                connection.commit();

            } catch (SQLException | RuntimeException | Error exception) {

                try {
                    connection.rollback();
                } catch (SQLException rollbackException) {
                    exception.addSuppressed(rollbackException);
                }

                throw exception;
            }
        }
    }
}