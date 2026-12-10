package com.pmch.backend;

import com.pmch.backend.support.DatabaseTestSupport;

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

    private static final String INSUFFICIENT_PRIVILEGE = "42501";
    private static final String INVALID_PARAMETER_VALUE = "22023";

    @Autowired
    private DataSource dataSource;

    private final List<UUID> fixtureIds = new ArrayList<>();

    @BeforeEach
    void verifyTestDatabase() throws SQLException {

        try (Connection connection = openApplicationConnection()) {
            assertTrue(connection.getAutoCommit());
        }
    }

    @AfterEach
    void removeFixtures() throws SQLException {

        if (fixtureIds.isEmpty()) {
            return;
        }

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

    // Vendor permitted operations

    @Test
    void vendorCanReadApprovedAppointmentFields()
            throws SQLException {

        UUID id = createAppointment();

        try (Connection connection =
                     DatabaseTestSupport.openVendorConnection();
             PreparedStatement statement =
                     connection.prepareStatement("""
                             SELECT *
                             FROM vendor.appointment_requests
                             WHERE appointment_id = ?
                             """)) {

            statement.setObject(1, id);

            try (ResultSet result = statement.executeQuery()) {

                assertTrue(result.next());

                List<String> columns = new ArrayList<>();

                for (int i = 1;
                     i <= result.getMetaData().getColumnCount();
                     i++) {

                    columns.add(
                            result.getMetaData().getColumnLabel(i)
                    );
                }

                assertEquals(
                        List.of(
                                "appointment_id",
                                "patient_id",
                                "first_name",
                                "last_name",
                                "appointment_time",
                                "doctor_id",
                                "read_status"
                        ),
                        columns
                );

                assertEquals(
                        id,
                        result.getObject("appointment_id", UUID.class)
                );

                assertEquals(
                        "K7M4X9P2R8D6T3W5",
                        result.getString("patient_id")
                );

                assertEquals(
                        "Dummy",
                        result.getString("first_name")
                );

                assertEquals(
                        "PermissionTest",
                        result.getString("last_name")
                );

                assertEquals(
                        "DOC001",
                        result.getString("doctor_id")
                );

                assertNotNull(
                        result.getObject("appointment_time")
                );

                assertFalse(result.getBoolean("read_status"));
                assertFalse(result.next());
            }
        }
    }

    @Test
    void vendorCanAcknowledgeAndStillReadAppointment()
            throws SQLException {

        UUID id = createAppointment();

        assertEquals(
                "ACKNOWLEDGED",
                acknowledgeAppointment(id)
        );

        OffsetDateTime firstPickup = getPickupTime(id);

        assertNotNull(firstPickup);

        assertEquals(
                "ALREADY_ACKNOWLEDGED",
                acknowledgeAppointment(id)
        );

        assertEquals(firstPickup, getPickupTime(id));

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
                assertTrue(result.getBoolean("read_status"));
            }
        }
    }

    @Test
    void vendorAcknowledgementOfUnknownAppointmentReturnsNotFound()
            throws SQLException {

        assertEquals(
                "NOT_FOUND",
                acknowledgeAppointment(UUID.randomUUID())
        );
    }

    @Test
    void vendorAcknowledgementOfNullReturnsNotFound()
            throws SQLException {

        assertEquals(
                "NOT_FOUND",
                acknowledgeAppointment(null)
        );
    }

    // Vendor prohibited operations

    @ParameterizedTest
    @ValueSource(strings = {
            "SELECT * FROM public.appointment_requests",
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
            "SELECT public.cleanup_expired_appointments(12)"
    })
    void vendorCannotPerformProhibitedOperations(String sql)
            throws SQLException {

        try (Connection connection =
                     DatabaseTestSupport.openVendorConnection()) {

            assertRejected(
                    connection,
                    sql,
                    INSUFFICIENT_PRIVILEGE
            );
        }
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "created_at",
            "picked_up_at"
    })
    void vendorCannotReadInternalTimestampColumns(String column)
            throws SQLException {

        try (Connection connection =
                     DatabaseTestSupport.openVendorConnection()) {

            assertRejected(
                    connection,
                    "SELECT " + column
                            + " FROM vendor.appointment_requests",
                    "42703"
            );
        }
    }

    // Application permitted operations

    @Test
    void applicationCanInsertAndReadApprovedAppointment()
            throws SQLException {

        UUID id = createAppointment();

        try (Connection connection = openApplicationConnection();
             PreparedStatement statement =
                     connection.prepareStatement("""
                             SELECT read_status, created_at, picked_up_at
                             FROM public.appointment_requests
                             WHERE appointment_id = ?
                             """)) {

            statement.setObject(1, id);

            try (ResultSet result = statement.executeQuery()) {

                assertTrue(result.next());
                assertFalse(result.getBoolean("read_status"));
                assertNotNull(result.getObject("created_at"));
                assertNull(result.getObject("picked_up_at"));
            }
        }
    }

    // Application prohibited operations

    @ParameterizedTest
    @ValueSource(strings = {
            "UPDATE public.appointment_requests SET read_status = TRUE WHERE FALSE",
            "UPDATE public.appointment_requests SET read_status = FALSE WHERE FALSE",
            "UPDATE public.appointment_requests SET first_name = 'Dummy' WHERE FALSE",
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
            "DROP TABLE public.appointment_requests"
    })
    void applicationCannotPerformProhibitedOperations(String sql)
            throws SQLException {

        try (Connection connection = openApplicationConnection()) {

            assertRejected(
                    connection,
                    sql,
                    INSUFFICIENT_PRIVILEGE
            );
        }
    }

    // Cleanup validation

    @ParameterizedTest
    @ValueSource(strings = {
            "0",
            "-1",
            "NULL::INTEGER"
    })
    void cleanupRejectsInvalidRetention(String retention)
            throws SQLException {

        try (Connection connection = openApplicationConnection()) {

            assertRejected(
                    connection,
                    "SELECT public.cleanup_expired_appointments("
                            + retention + ")",
                    INVALID_PARAMETER_VALUE
            );
        }
    }

    @Test
    void cleanupHonoursExactRetentionBoundaryAndProtectsUnread()
            throws SQLException {

        UUID expired = createAppointment();
        UUID boundary = createAppointment();
        UUID recent = createAppointment();
        UUID unread = createAppointment();

        try (Connection application = openApplicationConnection()) {

            application.setAutoCommit(false);

            try {
                OffsetDateTime transactionTime;

                // PostgreSQL CURRENT_TIMESTAMP remains constant
                // throughout this application transaction.
                try (Statement statement =
                             application.createStatement();
                     ResultSet result =
                             statement.executeQuery(
                                     "SELECT CURRENT_TIMESTAMP"
                             )) {

                    assertTrue(result.next());

                    transactionTime = result.getObject(
                            1,
                            OffsetDateTime.class
                    );
                }

                OffsetDateTime cutoff =
                        transactionTime.minusHours(12);

                prepareRetentionFixtures(
                        expired,
                        boundary,
                        recent,
                        unread,
                        cutoff
                );

                try (Statement statement =
                             application.createStatement();
                     ResultSet result =
                             statement.executeQuery("""
                                     SELECT public.cleanup_expired_appointments(12)
                                     """)) {

                    assertTrue(result.next());
                    assertEquals(2, result.getInt(1));
                }

                assertFalse(appointmentExists(application, expired));
                assertFalse(appointmentExists(application, boundary));
                assertTrue(appointmentExists(application, recent));
                assertTrue(appointmentExists(application, unread));

                application.commit();

            } catch (SQLException | RuntimeException | Error exception) {

                try {
                    application.rollback();
                } catch (SQLException rollbackException) {
                    exception.addSuppressed(rollbackException);
                }

                throw exception;
            }
        }
    }

    // Test helpers

    private Connection openApplicationConnection()
            throws SQLException {

        Connection connection = dataSource.getConnection();

        try {
            DatabaseTestSupport.verifyConnection(
                    connection,
                    "pmch_app"
            );

            return connection;

        } catch (SQLException | RuntimeException exception) {

            try {
                connection.close();
            } catch (SQLException closeException) {
                exception.addSuppressed(closeException);
            }

            throw exception;
        }
    }

    private UUID createAppointment() throws SQLException {

        UUID id = UUID.randomUUID();

        fixtureIds.add(id);

        try (Connection connection = openApplicationConnection();
             PreparedStatement statement =
                     connection.prepareStatement("""
                             INSERT INTO public.appointment_requests (
                                 appointment_id,
                                 patient_id,
                                 first_name,
                                 last_name,
                                 appointment_time,
                                 doctor_id
                             )
                             VALUES (?, ?, ?, ?, ?, ?)
                             """)) {

            statement.setObject(1, id);
            statement.setString(2, "K7M4X9P2R8D6T3W5");
            statement.setString(3, "Dummy");
            statement.setString(4, "PermissionTest");

            statement.setObject(
                    5,
                    OffsetDateTime.now().plusDays(1)
            );

            statement.setString(6, "DOC001");

            assertEquals(1, statement.executeUpdate());
        }

        return id;
    }

    private String acknowledgeAppointment(UUID id)
            throws SQLException {

        try (Connection connection =
                     DatabaseTestSupport.openVendorConnection();
             PreparedStatement statement =
                     connection.prepareStatement("""
                             SELECT vendor.acknowledge_appointment(?::UUID)
                             """)) {

            statement.setObject(1, id);

            try (ResultSet result = statement.executeQuery()) {

                assertTrue(result.next());

                return result.getString(1);
            }
        }
    }

    private OffsetDateTime getPickupTime(UUID id)
            throws SQLException {

        try (Connection connection = openApplicationConnection();
             PreparedStatement statement =
                     connection.prepareStatement("""
                             SELECT picked_up_at
                             FROM public.appointment_requests
                             WHERE appointment_id = ?
                             """)) {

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

    private boolean appointmentExists(
            Connection connection,
            UUID id
    ) throws SQLException {

        try (PreparedStatement statement =
                     connection.prepareStatement("""
                             SELECT EXISTS (
                                 SELECT 1
                                 FROM public.appointment_requests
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

    private void assertRejected(
            Connection connection,
            String sql,
            String expectedSqlState
    ) throws SQLException {

        // Roll back even if an operation unexpectedly succeeds.
        connection.setAutoCommit(false);

        try (Statement statement = connection.createStatement()) {

            SQLException exception = assertThrows(
                    SQLException.class,
                    () -> statement.execute(sql),
                    "Operation should have been rejected: " + sql
            );

            assertEquals(
                    expectedSqlState,
                    exception.getSQLState(),
                    "Unexpected SQLSTATE for: " + sql
            );

        } finally {
            connection.rollback();
        }
    }

    private void prepareRetentionFixtures(
            UUID expired,
            UUID boundary,
            UUID recent,
            UUID unread,
            OffsetDateTime cutoff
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

                setPickupTime(
                        connection,
                        expired,
                        cutoff.minusSeconds(1)
                );

                setPickupTime(
                        connection,
                        boundary,
                        cutoff
                );

                setPickupTime(
                        connection,
                        recent,
                        cutoff.plusSeconds(1)
                );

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

    private void setPickupTime(
            Connection connection,
            UUID id,
            OffsetDateTime pickupTime
    ) throws SQLException {

        try (PreparedStatement statement =
                     connection.prepareStatement("""
                             UPDATE public.appointment_requests
                             SET read_status = TRUE,
                                 picked_up_at = ?,
                                 created_at = ? - INTERVAL '1 hour'
                             WHERE appointment_id = ?
                             """)) {

            statement.setObject(1, pickupTime);
            statement.setObject(2, pickupTime);
            statement.setObject(3, id);

            assertEquals(1, statement.executeUpdate());
        }
    }
}