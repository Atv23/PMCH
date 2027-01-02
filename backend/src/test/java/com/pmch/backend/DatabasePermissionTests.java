package com.pmch.backend;

import com.pmch.backend.support.DatabaseTestSupport;
import com.pmch.backend.service.AppointmentReferenceGenerator;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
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
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
class DatabasePermissionTests {
    private static final String DENIED = "42501";
    private static final String INVALID = "22023";
    @Autowired private DataSource dataSource;
    private final List<UUID> fixtureIds = new ArrayList<>();
    private final OffsetDateTime fixtureBase = OffsetDateTime.now().minusDays(1);

    @BeforeEach
    void verifyTestDatabase() throws SQLException {
        try (Connection connection = app()) {
            assertTrue(connection.getAutoCommit());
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
    void vendorCanReadApprovedAppointmentFields() throws SQLException {
        UUID id = createAppointment();
        try (Connection connection = DatabaseTestSupport.openVendorConnection();
             PreparedStatement statement = connection.prepareStatement("""
                     SELECT * FROM vendor.appointment_requests
                     WHERE appointment_id = ?
                     """)) {
            statement.setObject(1, id);
            try (ResultSet result = statement.executeQuery()) {
                assertTrue(result.next());
                List<String> columns = new ArrayList<>();
                for (int i = 1; i <= result.getMetaData().getColumnCount(); i++) {
                    columns.add(result.getMetaData().getColumnLabel(i));
                }
                assertEquals(List.of(
                        "appointment_id", "patient_id", "first_name", "last_name",
                        "appointment_time", "doctor_id", "read_status",
                        "old_appointment_time", "appointment_cancelled_time"), columns);
                assertEquals(id, result.getObject("appointment_id", UUID.class));
                assertEquals("K7M4X9P2R8D6T3W5", result.getString("patient_id"));
                assertEquals("Dummy", result.getString("first_name"));
                assertEquals("PermissionTest", result.getString("last_name"));
                assertEquals("DOC001", result.getString("doctor_id"));
                assertNotNull(result.getObject("appointment_time"));
                assertFalse(result.getBoolean("read_status"));
                assertNull(result.getObject("old_appointment_time"));
                assertNull(result.getObject("appointment_cancelled_time"));
                assertFalse(result.next());
            }
        }
    }

    @Test
    void vendorCanAcknowledgeAndStillReadAppointment() throws SQLException {
        UUID id = createAppointment();
        assertEquals("ACKNOWLEDGED", acknowledge(id));
        OffsetDateTime first = getTimestamp(id, "picked_up_at");
        OffsetDateTime latest = getTimestamp(id, "last_acknowledged_at");
        assertNotNull(first);
        assertEquals(first.toInstant(), latest.toInstant());
        assertEquals("ALREADY_ACKNOWLEDGED", acknowledge(id));
        assertEquals(first, getTimestamp(id, "picked_up_at"));
        assertEquals(latest, getTimestamp(id, "last_acknowledged_at"));
        try (Connection connection = DatabaseTestSupport.openVendorConnection();
             PreparedStatement statement = connection.prepareStatement("""
                     SELECT read_status FROM vendor.appointment_requests
                     WHERE appointment_id = ?
                     """)) {
            statement.setObject(1, id);
            try (ResultSet result = statement.executeQuery()) {
                assertTrue(result.next());
                assertTrue(result.getBoolean(1));
            }
        }
    }

    @Test
    void vendorAcknowledgementOfUnknownAppointmentReturnsNotFound() throws SQLException {
        assertEquals("NOT_FOUND", acknowledge(UUID.randomUUID()));
    }

    @Test
    void vendorAcknowledgementOfNullReturnsNotFound() throws SQLException {
        assertEquals("NOT_FOUND", acknowledge(null));
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "SELECT * FROM public.appointment_requests",
            "SELECT appointment_reference FROM public.appointment_requests",
            "SELECT * FROM public.flyway_schema_history",
            "INSERT INTO vendor.appointment_requests (first_name) VALUES ('Dummy')",
            "UPDATE vendor.appointment_requests SET read_status = TRUE WHERE FALSE",
            "UPDATE vendor.appointment_requests SET read_status = FALSE WHERE FALSE",
            "UPDATE vendor.appointment_requests SET first_name = 'Dummy' WHERE FALSE",
            "UPDATE vendor.appointment_requests SET last_name = 'Dummy' WHERE FALSE",
            "UPDATE vendor.appointment_requests SET patient_id = 'DUMMY' WHERE FALSE",
            "UPDATE vendor.appointment_requests SET doctor_id = 'DOC002' WHERE FALSE",
            "UPDATE vendor.appointment_requests SET appointment_time = CURRENT_TIMESTAMP WHERE FALSE",
            "UPDATE vendor.appointment_requests SET appointment_id = gen_random_uuid() WHERE FALSE",
            "DELETE FROM vendor.appointment_requests WHERE FALSE",
            "UPDATE public.appointment_requests SET picked_up_at = CURRENT_TIMESTAMP WHERE FALSE",
            "UPDATE public.appointment_requests SET created_at = CURRENT_TIMESTAMP WHERE FALSE",
            "DELETE FROM public.appointment_requests WHERE FALSE",
            "TRUNCATE TABLE public.appointment_requests",
            "CREATE TABLE vendor.permission_test (id INTEGER)",
            "CREATE TABLE public.permission_test (id INTEGER)",
            "CREATE SCHEMA permission_test",
            "SELECT public.cleanup_expired_appointments(12)",
            "SELECT * FROM public.doctor_availability_blocks",
            "DELETE FROM public.doctor_availability_blocks WHERE FALSE",
            "SELECT public.cleanup_expired_availability_blocks(12)"
    })
    void vendorCannotPerformProhibitedOperations(String sql) throws SQLException {
        try (Connection connection = DatabaseTestSupport.openVendorConnection()) {
            assertRejected(connection, sql, DENIED);
        }
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "created_at", "picked_up_at", "last_acknowledged_at",
            "idempotency_key", "original_appointment_time"
    })
    void vendorCannotReadInternalColumns(String column) throws SQLException {
        try (Connection connection = DatabaseTestSupport.openVendorConnection()) {
            assertRejected(connection,
                    "SELECT " + column + " FROM vendor.appointment_requests", "42703");
        }
    }

    @Test
    void applicationCanInsertAndReadApprovedAppointment() throws SQLException {
        UUID id = createAppointment();
        try (Connection connection = app();
             PreparedStatement statement = connection.prepareStatement("""
                     SELECT read_status, created_at, picked_up_at, last_acknowledged_at
                     FROM public.appointment_requests WHERE appointment_id = ?
                     """)) {
            statement.setObject(1, id);
            try (ResultSet result = statement.executeQuery()) {
                assertTrue(result.next());
                assertFalse(result.getBoolean("read_status"));
                assertNotNull(result.getObject("created_at"));
                assertNull(result.getObject("picked_up_at"));
                assertNull(result.getObject("last_acknowledged_at"));
            }
        }
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "UPDATE public.appointment_requests SET first_name = 'Dummy' WHERE FALSE",
            "UPDATE public.appointment_requests SET appointment_reference = 'ABCDEFGH' WHERE FALSE",
            "UPDATE public.appointment_requests SET picked_up_at = CURRENT_TIMESTAMP WHERE FALSE",
            "UPDATE public.appointment_requests SET created_at = CURRENT_TIMESTAMP WHERE FALSE",
            "DELETE FROM public.appointment_requests WHERE FALSE",
            "TRUNCATE TABLE public.appointment_requests",
            "INSERT INTO public.appointment_requests (read_status) VALUES (TRUE)",
            "INSERT INTO public.appointment_requests (created_at) VALUES (CURRENT_TIMESTAMP)",
            "INSERT INTO public.appointment_requests (picked_up_at) VALUES (CURRENT_TIMESTAMP)",
            "SELECT * FROM public.flyway_schema_history",
            "SELECT * FROM vendor.appointment_requests",
            "SELECT vendor.acknowledge_appointment(NULL::UUID)",
            "CREATE TABLE public.permission_test (id INTEGER)",
            "CREATE TABLE vendor.permission_test (id INTEGER)",
            "CREATE SCHEMA permission_test",
            "ALTER TABLE public.appointment_requests DISABLE TRIGGER trg_appointment_pickup_time",
            "DROP TABLE public.appointment_requests",
            "DELETE FROM public.doctor_availability_blocks WHERE FALSE",
            "INSERT INTO public.doctor_availability_blocks (removed_at) VALUES (CURRENT_TIMESTAMP)",
            "INSERT INTO public.doctor_availability_blocks (removed_by) VALUES ('doctor')",
            "INSERT INTO public.doctor_availability_blocks (created_at) VALUES (CURRENT_TIMESTAMP)",
            "SELECT vendor.acknowledge_appointment(gen_random_uuid())"
    })
    void applicationCannotPerformProhibitedOperations(String sql) throws SQLException {
        try (Connection connection = app()) {
            assertRejected(connection, sql, DENIED);
        }
    }

    @Test
    void applicationCanResetReadStatusWithoutChangingAcknowledgementHistory()
            throws SQLException {
        UUID id = createAppointment();
        assertEquals("ACKNOWLEDGED", acknowledge(id));
        OffsetDateTime first = getTimestamp(id, "picked_up_at");
        OffsetDateTime latest = getTimestamp(id, "last_acknowledged_at");
        try (Connection connection = app();
             PreparedStatement statement = connection.prepareStatement("""
                     UPDATE public.appointment_requests
                     SET read_status = FALSE WHERE appointment_id = ?
                     """)) {
            statement.setObject(1, id);
            assertEquals(1, statement.executeUpdate());
        }
        try (Connection connection = app();
             PreparedStatement statement = connection.prepareStatement("""
                     SELECT read_status FROM public.appointment_requests
                     WHERE appointment_id = ?
                     """)) {
            statement.setObject(1, id);
            try (ResultSet result = statement.executeQuery()) {
                assertTrue(result.next());
                assertFalse(result.getBoolean(1));
            }
        }
        assertEquals(first, getTimestamp(id, "picked_up_at"));
        assertEquals(latest, getTimestamp(id, "last_acknowledged_at"));
    }

    @Test
    void applicationCannotAcknowledgeUnreadAppointment() throws SQLException {
        UUID id = createAppointment();
        try (Connection connection = app()) {
            assertRejected(connection,
                    "UPDATE public.appointment_requests SET read_status = TRUE WHERE appointment_id = '" + id + "'", DENIED);
        }
        assertNull(getTimestamp(id, "picked_up_at"));
        assertNull(getTimestamp(id, "last_acknowledged_at"));
        assertEquals("ACKNOWLEDGED", acknowledge(id));
        assertNotNull(getTimestamp(id, "picked_up_at"));
    }

    @Test
    void applicationHasReadStatusUpdatePrivilege() throws SQLException {
        try (Connection connection = app();
             Statement statement = connection.createStatement();
             ResultSet result = statement.executeQuery("""
                     SELECT has_column_privilege(current_user,
                         'public.appointment_requests', 'read_status', 'UPDATE')
                     """)) {
            assertTrue(result.next());
            assertTrue(result.getBoolean(1));
        }
    }

    @ParameterizedTest
    @ValueSource(strings = {"0", "-1", "11", "NULL::INTEGER"})
    void appointmentCleanupRejectsInvalidRetention(String hours) throws SQLException {
        try (Connection connection = app()) {
            assertRejected(connection,
                    "SELECT public.cleanup_expired_appointments(" + hours + ")", INVALID);
        }
    }

    @ParameterizedTest
    @ValueSource(strings = {"0", "-1", "11", "NULL::INTEGER"})
    void availabilityCleanupRejectsInvalidRetention(String hours) throws SQLException {
        try (Connection connection = app()) {
            assertRejected(connection,
                    "SELECT public.cleanup_expired_availability_blocks(" + hours + ")",
                    INVALID);
        }
    }

    @Test
    void cleanupHonoursExactRetentionBoundaryAndProtectsUnread()
            throws SQLException {
        UUID expired = createAppointment();
        UUID boundary = createAppointment();
        UUID recent = createAppointment();
        UUID unread = createAppointment();

        try (Connection application = app()) {
            application.setAutoCommit(false);
            try {
                OffsetDateTime current;
                try (Statement statement = application.createStatement();
                     ResultSet result = statement.executeQuery("SELECT CURRENT_TIMESTAMP")) {
                    assertTrue(result.next());
                    current = result.getObject(1, OffsetDateTime.class);
                }
                OffsetDateTime cutoff = current.minusHours(12);
                prepareRetentionFixtures(expired, boundary, recent, unread, cutoff);
                try (Statement statement = application.createStatement();
                     ResultSet result = statement.executeQuery("""
                             SELECT public.cleanup_expired_appointments(12)
                             """)) {
                    assertTrue(result.next());
                    assertEquals(2, result.getInt(1));
                }
                assertFalse(exists(application, expired));
                assertFalse(exists(application, boundary));
                assertTrue(exists(application, recent));
                assertTrue(exists(application, unread));
                application.commit();
            } catch (SQLException | RuntimeException | Error exception) {
                try {
                    application.rollback();
                } catch (SQLException rollbackFailure) {
                    exception.addSuppressed(rollbackFailure);
                }
                throw exception;
            }
        }
    }

    private Connection app() throws SQLException {
        Connection connection = dataSource.getConnection();
        try {
            DatabaseTestSupport.verifyConnection(connection, "pmch_app");
            return connection;
        } catch (SQLException | RuntimeException ex) {
            connection.close();
            throw ex;
        }
    }

    private UUID createAppointment() throws SQLException {
        UUID id = UUID.randomUUID();
        fixtureIds.add(id);
        try (Connection connection = app();
             PreparedStatement statement = connection.prepareStatement("""
                     INSERT INTO public.appointment_requests
                         (appointment_id, patient_id, first_name, last_name,
                          appointment_time, doctor_id, appointment_reference)
                     VALUES (?, ?, ?, ?, ?, ?, ?)
                     """)) {
            statement.setObject(1, id);
            statement.setString(2, "K7M4X9P2R8D6T3W5");
            statement.setString(3, "Dummy");
            statement.setString(4, "PermissionTest");
            statement.setObject(5, fixtureBase.minusMinutes(fixtureIds.size()));
            statement.setString(6, "DOC001");
            statement.setString(7, AppointmentReferenceGenerator.generate());
            assertEquals(1, statement.executeUpdate());
        }
        return id;
    }

    private String acknowledge(UUID id) throws SQLException {
        try (Connection connection = DatabaseTestSupport.openVendorConnection();
             PreparedStatement statement = connection.prepareStatement("""
                     SELECT vendor.acknowledge_appointment(?::UUID)
                     """)) {
            statement.setObject(1, id);
            try (ResultSet result = statement.executeQuery()) {
                assertTrue(result.next());
                return result.getString(1);
            }
        }
    }

    private OffsetDateTime getTimestamp(UUID id, String column) throws SQLException {
        if (!List.of("picked_up_at", "last_acknowledged_at").contains(column)) {
            throw new IllegalArgumentException("Unexpected timestamp column");
        }
        try (Connection connection = app();
             PreparedStatement statement = connection.prepareStatement(
                     "SELECT " + column + " FROM public.appointment_requests WHERE appointment_id = ?")) {
            statement.setObject(1, id);
            try (ResultSet result = statement.executeQuery()) {
                assertTrue(result.next());
                return result.getObject(1, OffsetDateTime.class);
            }
        }
    }

    private boolean exists(Connection connection, UUID id) throws SQLException {
        try (PreparedStatement statement = connection.prepareStatement("""
                SELECT EXISTS (SELECT 1 FROM public.appointment_requests
                               WHERE appointment_id = ?)
                """)) {
            statement.setObject(1, id);
            try (ResultSet result = statement.executeQuery()) {
                assertTrue(result.next());
                return result.getBoolean(1);
            }
        }
    }

    private void assertRejected(Connection connection, String sql, String state)
            throws SQLException {
        connection.setAutoCommit(false);
        try (Statement statement = connection.createStatement()) {
            SQLException exception = assertThrows(SQLException.class,
                    () -> statement.execute(sql),
                    "Operation should have been rejected: " + sql);
            assertEquals(state, exception.getSQLState(), "Unexpected SQLSTATE for: " + sql);
        } finally {
            connection.rollback();
        }
    }

    private void prepareRetentionFixtures(
            UUID expired, UUID boundary, UUID recent, UUID unread,
            OffsetDateTime cutoff) throws SQLException {
        try (Connection connection = DatabaseTestSupport.openMigratorConnection()) {
            connection.setAutoCommit(false);
            try {
                try (Statement statement = connection.createStatement()) {
                    statement.execute("""
                            ALTER TABLE public.appointment_requests
                            DISABLE TRIGGER trg_appointment_pickup_time
                            """);
                }
                setPickup(connection, expired, cutoff.minusSeconds(1));
                setPickup(connection, boundary, cutoff);
                setPickup(connection, recent, cutoff.plusSeconds(1));
                try (PreparedStatement statement = connection.prepareStatement("""
                        UPDATE public.appointment_requests
                        SET created_at = CURRENT_TIMESTAMP - INTERVAL '30 days'
                        WHERE appointment_id = ?
                        """)) {
                    statement.setObject(1, unread);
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

    private void setPickup(Connection connection, UUID id, OffsetDateTime value)
            throws SQLException {
        try (PreparedStatement statement = connection.prepareStatement("""
                UPDATE public.appointment_requests
                SET read_status = TRUE,
                    picked_up_at = ?,
                    last_acknowledged_at = ?,
                    created_at = ? - INTERVAL '1 hour'
                WHERE appointment_id = ?
                """)) {
            statement.setObject(1, value);
            statement.setObject(2, value);
            statement.setObject(3, value);
            statement.setObject(4, id);
            assertEquals(1, statement.executeUpdate());
        }
    }
}
