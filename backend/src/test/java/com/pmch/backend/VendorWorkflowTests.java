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
    @Autowired private AppointmentRepository repository;
    @Autowired private DataSource dataSource;
    private final List<UUID> fixtureIds = new ArrayList<>();

    @BeforeEach
    void verifyTestDatabase() throws SQLException {
        try (Connection connection = dataSource.getConnection()) {
            DatabaseTestSupport.verifyConnection(connection, "pmch_app");
        }
    }

    @AfterEach
    void removeFixtures() throws SQLException {
        try (Connection connection = DatabaseTestSupport.openMigratorConnection();
             PreparedStatement statement = connection.prepareStatement("""
                     DELETE FROM public.appointment_requests WHERE appointment_id = ?
                     """)) {
            for (UUID id : fixtureIds) {
                statement.setObject(1, id);
                statement.executeUpdate();
            }
        }
        fixtureIds.clear();
    }

    @Test
    void shouldCompleteVendorImportAndRetentionLifecycle() throws SQLException {
        UUID id = createAppointment();
        Set<UUID> importedAppointments = new HashSet<>();
        assertTrue(isVisibleToVendor(id));
        assertFalse(isReadByVendor(id));
        assertTrue(importedAppointments.add(id));
        assertEquals("ACKNOWLEDGED", acknowledge(id));
        OffsetDateTime first = getTimestamp(id, "picked_up_at");
        OffsetDateTime latest = getTimestamp(id, "last_acknowledged_at");
        assertNotNull(first);
        assertNotNull(latest);
        assertTrue(isReadByVendor(id));
        assertFalse(importedAppointments.add(id));
        assertEquals("ALREADY_ACKNOWLEDGED", acknowledge(id));
        assertEquals(1, importedAppointments.size());
        assertEquals(first, getTimestamp(id, "picked_up_at"));
        assertEquals(latest, getTimestamp(id, "last_acknowledged_at"));
        repository.deleteExpiredReadAppointments(12);
        assertTrue(isVisibleToVendor(id));
        ageAcknowledgedAppointment(id);
        repository.deleteExpiredReadAppointments(12);
        assertFalse(repository.existsById(id));
        assertFalse(isVisibleToVendor(id));
        assertEquals("NOT_FOUND", acknowledge(id));
        assertTrue(importedAppointments.contains(id));
        assertEquals(1, importedAppointments.size());
    }

    @Test
    void shouldKeepFailedImportUnreadUntilSuccessfulRetry() throws SQLException {
        UUID id = createAppointment();
        Set<UUID> importedAppointments = new HashSet<>();
        assertTrue(isVisibleToVendor(id));
        assertFalse(isReadByVendor(id));
        assertThrows(IllegalStateException.class,
                () -> simulateImport(importedAppointments, id, false));
        assertFalse(importedAppointments.contains(id));
        assertFalse(isReadByVendor(id));
        assertNull(getTimestamp(id, "picked_up_at"));
        assertNull(getTimestamp(id, "last_acknowledged_at"));
        repository.deleteExpiredReadAppointments(12);
        assertTrue(isVisibleToVendor(id));
        simulateImport(importedAppointments, id, true);
        assertEquals("ACKNOWLEDGED", acknowledge(id));
        assertTrue(importedAppointments.contains(id));
        assertTrue(isReadByVendor(id));
        assertNotNull(getTimestamp(id, "picked_up_at"));
    }

    @Test
    void shouldSerializeConcurrentVendorAcknowledgements() throws Exception {
        UUID id = createAppointment();
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Future<String> first = executor.submit(
                    () -> acknowledgeConcurrently(id, ready, start));
            Future<String> second = executor.submit(
                    () -> acknowledgeConcurrently(id, ready, start));
            assertTrue(ready.await(10, TimeUnit.SECONDS),
                    "Both vendor connections must be ready");
            start.countDown();
            assertEquals(Set.of("ACKNOWLEDGED", "ALREADY_ACKNOWLEDGED"),
                    Set.of(first.get(15, TimeUnit.SECONDS),
                           second.get(15, TimeUnit.SECONDS)));
            assertTrue(isReadByVendor(id));
            OffsetDateTime firstPickup = getTimestamp(id, "picked_up_at");
            OffsetDateTime latest = getTimestamp(id, "last_acknowledged_at");
            assertNotNull(firstPickup);
            assertNotNull(latest);
            assertEquals("ALREADY_ACKNOWLEDGED", acknowledge(id));
            assertEquals(firstPickup, getTimestamp(id, "picked_up_at"));
            assertEquals(latest, getTimestamp(id, "last_acknowledged_at"));
        } finally {
            start.countDown();
            executor.shutdownNow();
            assertTrue(executor.awaitTermination(15, TimeUnit.SECONDS));
        }
    }

    @Test
    void shouldNotResetFirstPickupWhenPreviouslyReadRequestBecomesUnreadAgain()
            throws SQLException {
        UUID id = createAppointment();
        assertEquals("ACKNOWLEDGED", acknowledge(id));
        OffsetDateTime first = getTimestamp(id, "picked_up_at");
        OffsetDateTime oldLatest = getTimestamp(id, "last_acknowledged_at");
        try (Connection connection = DatabaseTestSupport.openMigratorConnection();
             PreparedStatement statement = connection.prepareStatement("""
                     UPDATE public.appointment_requests SET read_status = FALSE
                     WHERE appointment_id = ?
                     """)) {
            statement.setObject(1, id);
            assertEquals(1, statement.executeUpdate());
        }
        assertEquals("ACKNOWLEDGED", acknowledge(id));
        assertEquals(first, getTimestamp(id, "picked_up_at"));
        assertFalse(getTimestamp(id, "last_acknowledged_at")
                .toInstant().isBefore(oldLatest.toInstant()));
    }

    private UUID createAppointment() {
        Appointment saved = repository.saveAndFlush(new Appointment(
                "K7M4X9P2R8D6T3W5", "Dummy", "VendorWorkflow",
                OffsetDateTime.now().minusDays(1), "DOC001"));
        UUID id = saved.getAppointmentId();
        assertNotNull(id);
        fixtureIds.add(id);
        return id;
    }

    private void simulateImport(Set<UUID> store, UUID id, boolean success) {
        if (!success) {
            throw new IllegalStateException("Simulated vendor import failure");
        }
        store.add(id);
    }

    private boolean isVisibleToVendor(UUID id) throws SQLException {
        try (Connection connection = DatabaseTestSupport.openVendorConnection();
             PreparedStatement statement = connection.prepareStatement("""
                     SELECT EXISTS (SELECT 1 FROM vendor.appointment_requests
                                    WHERE appointment_id = ?)
                     """)) {
            statement.setObject(1, id);
            try (ResultSet result = statement.executeQuery()) {
                assertTrue(result.next());
                return result.getBoolean(1);
            }
        }
    }

    private boolean isReadByVendor(UUID id) throws SQLException {
        try (Connection connection = DatabaseTestSupport.openVendorConnection();
             PreparedStatement statement = connection.prepareStatement("""
                     SELECT read_status FROM vendor.appointment_requests
                     WHERE appointment_id = ?
                     """)) {
            statement.setObject(1, id);
            try (ResultSet result = statement.executeQuery()) {
                assertTrue(result.next());
                return result.getBoolean(1);
            }
        }
    }

    private String acknowledge(UUID id) throws SQLException {
        try (Connection connection = DatabaseTestSupport.openVendorConnection()) {
            return acknowledge(connection, id);
        }
    }

    private String acknowledge(Connection connection, UUID id) throws SQLException {
        try (PreparedStatement statement = connection.prepareStatement("""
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

    private String acknowledgeConcurrently(UUID id, CountDownLatch ready,
            CountDownLatch start) throws Exception {
        try (Connection connection = DatabaseTestSupport.openVendorConnection()) {
            ready.countDown();
            if (!start.await(10, TimeUnit.SECONDS)) {
                throw new IllegalStateException("Concurrent acknowledgement did not start");
            }
            return acknowledge(connection, id);
        }
    }

    private OffsetDateTime getTimestamp(UUID id, String column)
            throws SQLException {
        if (!List.of("picked_up_at", "last_acknowledged_at").contains(column)) {
            throw new IllegalArgumentException("Invalid timestamp column");
        }
        try (Connection connection = dataSource.getConnection();
             PreparedStatement statement = connection.prepareStatement(
                     "SELECT " + column + " FROM public.appointment_requests WHERE appointment_id = ?")) {
            DatabaseTestSupport.verifyConnection(connection, "pmch_app");
            statement.setObject(1, id);
            try (ResultSet result = statement.executeQuery()) {
                assertTrue(result.next());
                return result.getObject(1, OffsetDateTime.class);
            }
        }
    }

    private void ageAcknowledgedAppointment(UUID id) throws SQLException {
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
                        SET picked_up_at = CURRENT_TIMESTAMP - INTERVAL '13 hours',
                            last_acknowledged_at = CURRENT_TIMESTAMP - INTERVAL '13 hours',
                            created_at = CURRENT_TIMESTAMP - INTERVAL '14 hours'
                        WHERE appointment_id = ? AND read_status = TRUE
                        """)) {
                    statement.setObject(1, id);
                    assertEquals(1, statement.executeUpdate());
                }
                try (Statement statement = connection.createStatement()) {
                    statement.execute("""
                            ALTER TABLE public.appointment_requests
                            ENABLE TRIGGER trg_appointment_pickup_time
                            """);
                }
                connection.commit();
            } catch (SQLException | RuntimeException | Error ex) {
                try {
                    connection.rollback();
                } catch (SQLException rollbackFailure) {
                    ex.addSuppressed(rollbackFailure);
                }
                throw ex;
            }
        }
    }
}
