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
    @Autowired private AppointmentRepository repository;
    @Autowired private AppointmentCleanupService cleanupService;
    @Autowired private DataSource dataSource;
    private final List<UUID> ids = new ArrayList<>();

    @BeforeEach
    void verifyTestDatabase() throws SQLException {
        try (Connection connection = dataSource.getConnection()) {
            DatabaseTestSupport.verifyConnection(connection, "pmch_app");
        }
    }

    @AfterEach
    void cleanFixtures() throws SQLException {
        try (Connection connection = DatabaseTestSupport.openMigratorConnection();
             PreparedStatement statement = connection.prepareStatement("""
                     DELETE FROM public.appointment_requests WHERE appointment_id = ?
                     """)) {
            for (UUID id : ids) {
                statement.setObject(1, id);
                statement.executeUpdate();
            }
        }
        ids.clear();
    }

    @Test
    void shouldDeleteOnlyExpiredReadAppointments() throws SQLException {
        UUID unread = createAppointment(false);
        UUID recentlyRead = createAppointment(false);
        UUID expired = createAppointment(false);
        UUID boundary = createAppointment(false);
        setAcknowledgementAge(recentlyRead, 11);
        setAcknowledgementAge(expired, 13);
        setAcknowledgementAge(boundary, 12);
        cleanupService.cleanupExpiredAppointments();
        assertTrue(repository.existsById(unread));
        assertTrue(repository.existsById(recentlyRead));
        assertFalse(repository.existsById(expired));
        assertFalse(repository.existsById(boundary));
    }

    @Test
    void shouldRespectConfiguredRetentionPeriod() throws SQLException {
        UUID first = createAppointment(false);
        UUID second = createAppointment(false);
        setAcknowledgementAge(first, 13);
        setAcknowledgementAge(second, 25);
        assertEquals(1, repository.deleteExpiredReadAppointments(24));
        assertTrue(repository.existsById(first));
        assertFalse(repository.existsById(second));
    }

    @Test
    void shouldRetainUnreadAppointmentsRegardlessOfAge() throws SQLException {
        UUID unread = createAppointment(false);
        try (Connection connection = DatabaseTestSupport.openMigratorConnection();
             PreparedStatement statement = connection.prepareStatement("""
                     UPDATE public.appointment_requests
                     SET created_at = CURRENT_TIMESTAMP - INTERVAL '30 days'
                     WHERE appointment_id = ?
                     """)) {
            statement.setObject(1, unread);
            assertEquals(1, statement.executeUpdate());
        }
        cleanupService.cleanupExpiredAppointments();
        assertTrue(repository.existsById(unread));
    }

    @Test
    void shouldNotDeleteFutureAppointmentEvenWithOldAcknowledgement()
            throws SQLException {
        UUID future = createAppointment(true);
        setAcknowledgementAge(future, 25);
        cleanupService.cleanupExpiredAppointments();
        assertTrue(repository.existsById(future));
    }

    @Test
    void shouldUseLatestAcknowledgementInsteadOfFirstPickup() throws SQLException {
        UUID id = createAppointment(false);
        setAcknowledgementAge(id, 25);
        setDifferentPickupAndAcknowledgementAge(id, 25, 1);
        cleanupService.cleanupExpiredAppointments();
        assertTrue(repository.existsById(id));
    }

    private UUID createAppointment(boolean future) {
        var appointment = repository.saveAndFlush(new Appointment(
                "K7M4X9P2R8D6T3W5", "Dummy", "Cleanup",
                future ? OffsetDateTime.now().plusDays(1)
                        : OffsetDateTime.now().minusDays(1),
                "DOC001"));
        ids.add(appointment.getAppointmentId());
        return appointment.getAppointmentId();
    }

    private void setAcknowledgementAge(UUID id, int hours) throws SQLException {
        setDifferentPickupAndAcknowledgementAge(id, hours, hours);
    }

    private void setDifferentPickupAndAcknowledgementAge(
            UUID id, int firstHours, int latestHours) throws SQLException {
        try (Connection connection = DatabaseTestSupport.openMigratorConnection()) {
            connection.setAutoCommit(false);
            try {
                try (Statement statement = connection.createStatement()) {
                    statement.execute("""
                            ALTER TABLE public.appointment_requests
                            DISABLE TRIGGER trg_appointment_pickup_time
                            """);
                }
                try (PreparedStatement statement = connection.prepareStatement("""
                        UPDATE public.appointment_requests
                        SET read_status = TRUE,
                            picked_up_at = CURRENT_TIMESTAMP - (? * INTERVAL '1 hour'),
                            last_acknowledged_at = CURRENT_TIMESTAMP - (? * INTERVAL '1 hour')
                        WHERE appointment_id = ?
                        """)) {
                    statement.setInt(1, firstHours);
                    statement.setInt(2, latestHours);
                    statement.setObject(3, id);
                    assertEquals(1, statement.executeUpdate());
                }
                try (Statement statement = connection.createStatement()) {
                    statement.execute("""
                            ALTER TABLE public.appointment_requests
                            ENABLE TRIGGER trg_appointment_pickup_time
                            """);
                }
                connection.commit();
            } catch (SQLException | RuntimeException | Error exception) {
                try {
                    connection.rollback();
                } catch (SQLException rollbackFailure) {
                    exception.addSuppressed(rollbackFailure);
                }
                throw exception;
            }
        }
    }
}
