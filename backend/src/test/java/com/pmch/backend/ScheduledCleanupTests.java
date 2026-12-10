package com.pmch.backend;

import com.pmch.backend.entity.Appointment;
import com.pmch.backend.repository.AppointmentRepository;
import com.pmch.backend.support.DatabaseTestSupport;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.annotation.DirtiesContext;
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
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(properties = {
        "pmch.cleanup.enabled=true",
        "pmch.cleanup.interval-ms=250",
        "pmch.cleanup.retention-hours=12"
})
@ActiveProfiles("test")
@DirtiesContext(
        classMode = DirtiesContext.ClassMode.AFTER_CLASS
)
class ScheduledCleanupTests {

    @Autowired
    private AppointmentRepository appointmentRepository;

    @Autowired
    private DataSource dataSource;

    private final List<UUID> fixtureIds = new ArrayList<>();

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
    void removeFixtures() throws SQLException {

        try (Connection connection =
                     DatabaseTestSupport.openMigratorConnection();
             PreparedStatement statement =
                     connection.prepareStatement("""
                             DELETE FROM public.appointment_requests
                             WHERE appointment_id = ?
                             """)) {

            for (UUID id : fixtureIds) {
                statement.setObject(1, id);
                statement.executeUpdate();
            }
        }

        fixtureIds.clear();
    }

    @Test
    void shouldAutomaticallyDeleteOnlyExpiredAcknowledgedAppointments()
            throws Exception {

        UUID expired = createAppointment();
        UUID recent = createAppointment();
        UUID unread = createAppointment();

        assertTrue(appointmentRepository.existsById(expired));
        assertTrue(appointmentRepository.existsById(recent));
        assertTrue(appointmentRepository.existsById(unread));

        prepareCleanupFixtures(expired, recent, unread);

        // Do not invoke the cleanup service or function manually.
        // Wait for Spring's actual scheduled cleanup task.
        long deadline = System.nanoTime()
                + TimeUnit.SECONDS.toNanos(10);

        while (appointmentRepository.existsById(expired)
                && System.nanoTime() < deadline) {

            Thread.sleep(100);
        }

        assertFalse(
                appointmentRepository.existsById(expired),
                "Scheduler must delete expired acknowledged requests"
        );

        assertTrue(
                appointmentRepository.existsById(recent),
                "Scheduler must retain recent acknowledged requests"
        );

        assertTrue(
                appointmentRepository.existsById(unread),
                "Scheduler must retain unread requests"
        );
    }

    private UUID createAppointment() {

        Appointment appointment = new Appointment(
                "K7M4X9P2R8D6T3W5",
                "Dummy",
                "ScheduledCleanup",
                OffsetDateTime.now().plusDays(1),
                "DOC001"
        );

        Appointment saved =
                appointmentRepository.saveAndFlush(appointment);

        UUID id = saved.getAppointmentId();

        assertNotNull(id);

        fixtureIds.add(id);

        return id;
    }

    private void prepareCleanupFixtures(
            UUID expired,
            UUID recent,
            UUID unread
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

                setPickupAge(connection, expired, 13);
                setPickupAge(connection, recent, 1);

                try (PreparedStatement statement =
                             connection.prepareStatement("""
                                     UPDATE public.appointment_requests
                                     SET created_at =
                                         CURRENT_TIMESTAMP - INTERVAL '30 days'
                                     WHERE appointment_id = ?
                                     """)) {

                    statement.setObject(1, unread);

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

    private void setPickupAge(
            Connection connection,
            UUID id,
            int hours
    ) throws SQLException {

        try (PreparedStatement statement =
                     connection.prepareStatement("""
                             UPDATE public.appointment_requests
                             SET read_status = TRUE,
                                 picked_up_at = CURRENT_TIMESTAMP
                                     - (? * INTERVAL '1 hour'),
                                 created_at = CURRENT_TIMESTAMP
                                     - (? * INTERVAL '1 hour')
                             WHERE appointment_id = ?
                             """)) {

            statement.setInt(1, hours);
            statement.setInt(2, hours + 1);
            statement.setObject(3, id);

            assertEquals(1, statement.executeUpdate());
        }
    }
}