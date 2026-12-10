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
import java.sql.Statement;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
class VendorWorkflowTests {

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
    void shouldCompleteVendorImportAndRetentionLifecycle()
            throws SQLException {

        UUID id = createAppointment();

        // Simulated vendor-side UUID deduplication store.
        Set<UUID> importedAppointments = new HashSet<>();

        assertTrue(isVisibleToVendor(id));
        assertFalse(isReadByVendor(id));

        // Import successfully before acknowledging pickup.
        assertTrue(importedAppointments.add(id));

        assertEquals(
                "ACKNOWLEDGED",
                acknowledgeAppointment(id)
        );

        OffsetDateTime firstPickup = getPickupTime(id);

        assertNotNull(firstPickup);
        assertTrue(isReadByVendor(id));

        // Simulate retry after an uncertain acknowledgement response.
        assertFalse(importedAppointments.add(id));

        assertEquals(
                "ALREADY_ACKNOWLEDGED",
                acknowledgeAppointment(id)
        );

        assertEquals(1, importedAppointments.size());
        assertEquals(firstPickup, getPickupTime(id));

        // Recently acknowledged requests must remain available.
        appointmentRepository.deleteExpiredReadAppointments(12);

        assertTrue(isVisibleToVendor(id));

        // Simulate passage of the retention period.
        ageAcknowledgedAppointment(id);

        appointmentRepository.deleteExpiredReadAppointments(12);

        assertFalse(appointmentRepository.existsById(id));
        assertFalse(isVisibleToVendor(id));

        assertEquals(
                "NOT_FOUND",
                acknowledgeAppointment(id)
        );

        // Vendor-side import remains independent of PMCH cleanup.
        assertTrue(importedAppointments.contains(id));
        assertEquals(1, importedAppointments.size());
    }

    @Test
    void shouldKeepFailedImportUnreadUntilSuccessfulRetry()
            throws SQLException {

        UUID id = createAppointment();

        Set<UUID> importedAppointments = new HashSet<>();

        assertTrue(isVisibleToVendor(id));
        assertFalse(isReadByVendor(id));

        // Simulate a failed vendor import.
        assertThrows(
                IllegalStateException.class,
                () -> simulateImport(
                        importedAppointments,
                        id,
                        false
                )
        );

        assertFalse(importedAppointments.contains(id));
        assertFalse(isReadByVendor(id));
        assertNull(getPickupTime(id));

        // Cleanup must not remove an unread request.
        appointmentRepository.deleteExpiredReadAppointments(12);

        assertTrue(isVisibleToVendor(id));

        // A later successful import permits acknowledgement.
        simulateImport(importedAppointments, id, true);

        assertEquals(
                "ACKNOWLEDGED",
                acknowledgeAppointment(id)
        );

        assertTrue(importedAppointments.contains(id));
        assertTrue(isReadByVendor(id));
        assertNotNull(getPickupTime(id));
    }

    @Test
    void shouldSerializeConcurrentVendorAcknowledgements()
            throws Exception {

        UUID id = createAppointment();

        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);

        ExecutorService executor =
                Executors.newFixedThreadPool(2);

        try {
            Future<String> first = executor.submit(
                    () -> acknowledgeConcurrently(
                            id,
                            ready,
                            start
                    )
            );

            Future<String> second = executor.submit(
                    () -> acknowledgeConcurrently(
                            id,
                            ready,
                            start
                    )
            );

            assertTrue(
                    ready.await(10, TimeUnit.SECONDS),
                    "Both vendor connections must be ready"
            );

            start.countDown();

            String firstResult =
                    first.get(15, TimeUnit.SECONDS);

            String secondResult =
                    second.get(15, TimeUnit.SECONDS);

            assertEquals(
                    Set.of(
                            "ACKNOWLEDGED",
                            "ALREADY_ACKNOWLEDGED"
                    ),
                    new HashSet<>(
                            List.of(firstResult, secondResult)
                    )
            );

            assertTrue(isReadByVendor(id));

            OffsetDateTime firstPickup = getPickupTime(id);

            assertNotNull(firstPickup);

            assertEquals(
                    "ALREADY_ACKNOWLEDGED",
                    acknowledgeAppointment(id)
            );

            assertEquals(firstPickup, getPickupTime(id));

        } finally {
            start.countDown();
            executor.shutdownNow();

            assertTrue(
                    executor.awaitTermination(
                            15,
                            TimeUnit.SECONDS
                    ),
                    "Vendor worker threads must terminate"
            );
        }
    }

    private UUID createAppointment() {

        Appointment appointment = new Appointment(
                "K7M4X9P2R8D6T3W5",
                "Dummy",
                "VendorWorkflow",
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

    private void simulateImport(
            Set<UUID> importedAppointments,
            UUID id,
            boolean successful
    ) {

        if (!successful) {
            throw new IllegalStateException(
                    "Simulated vendor import failure"
            );
        }

        importedAppointments.add(id);
    }

    private boolean isVisibleToVendor(UUID id)
            throws SQLException {

        try (Connection connection =
                     DatabaseTestSupport.openVendorConnection();
             PreparedStatement statement =
                     connection.prepareStatement("""
                             SELECT EXISTS (
                                 SELECT 1
                                 FROM vendor.appointment_requests
                                 WHERE appointment_id = ?
                             )
                             """)) {

            statement.setObject(1, id);

            try (ResultSet result = statement.executeQuery()) {

                assertTrue(result.next());

                return result.getBoolean(1);
            }
        }
    }

    private boolean isReadByVendor(UUID id)
            throws SQLException {

        try (Connection connection =
                     DatabaseTestSupport.openVendorConnection();
             PreparedStatement statement =
                     connection.prepareStatement("""
                             SELECT read_status
                             FROM vendor.appointment_requests
                             WHERE appointment_id = ?
                             """)) {

            statement.setObject(1, id);

            try (ResultSet result = statement.executeQuery()) {

                assertTrue(result.next());

                return result.getBoolean(1);
            }
        }
    }

    private String acknowledgeAppointment(UUID id)
            throws SQLException {

        try (Connection connection =
                     DatabaseTestSupport.openVendorConnection()) {

            return acknowledgeAppointment(connection, id);
        }
    }

    private String acknowledgeAppointment(
            Connection connection,
            UUID id
    ) throws SQLException {

        try (PreparedStatement statement =
                     connection.prepareStatement("""
                             SELECT vendor.acknowledge_appointment(?)
                             """)) {

            statement.setQueryTimeout(10);
            statement.setObject(1, id);

            try (ResultSet result = statement.executeQuery()) {

                assertTrue(result.next());

                return result.getString(1);
            }
        }
    }

    private String acknowledgeConcurrently(
            UUID id,
            CountDownLatch ready,
            CountDownLatch start
    ) throws Exception {

        try (Connection connection =
                     DatabaseTestSupport.openVendorConnection()) {

            ready.countDown();

            if (!start.await(10, TimeUnit.SECONDS)) {

                throw new IllegalStateException(
                        "Concurrent acknowledgement did not start"
                );
            }

            return acknowledgeAppointment(connection, id);
        }
    }

    private OffsetDateTime getPickupTime(UUID id)
            throws SQLException {

        try (Connection connection = dataSource.getConnection();
             PreparedStatement statement =
                     connection.prepareStatement("""
                             SELECT picked_up_at
                             FROM public.appointment_requests
                             WHERE appointment_id = ?
                             """)) {

            DatabaseTestSupport.verifyConnection(
                    connection,
                    "pmch_app"
            );

            statement.setObject(1, id);

            try (ResultSet result = statement.executeQuery()) {

                assertTrue(result.next());

                return result.getObject(
                        1,
                        OffsetDateTime.class
                );
            }
        }
    }

    private void ageAcknowledgedAppointment(UUID id)
            throws SQLException {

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
                                     SET picked_up_at =
                                             CURRENT_TIMESTAMP - INTERVAL '13 hours',
                                         created_at =
                                             CURRENT_TIMESTAMP - INTERVAL '14 hours'
                                     WHERE appointment_id = ?
                                       AND read_status = TRUE
                                     """)) {

                    statement.setObject(1, id);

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