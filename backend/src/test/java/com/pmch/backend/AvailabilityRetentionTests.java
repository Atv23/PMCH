package com.pmch.backend;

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
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
class AvailabilityRetentionTests {
    @Autowired private DataSource datasource;
    private final List<UUID> fixtures = new ArrayList<>();

    @BeforeEach
    void verifyTestDatabase() throws SQLException {
        try (Connection connection = app()) {
            assertTrue(connection.getAutoCommit());
        }
    }

    @AfterEach
    void cleanupFixtures() throws SQLException {
        try (Connection connection = DatabaseTestSupport.openMigratorConnection();
             PreparedStatement statement = connection.prepareStatement("""
                     DELETE FROM public.doctor_availability_blocks WHERE id = ?
                     """)) {
            for (UUID id : fixtures) {
                statement.setObject(1, id);
                statement.executeUpdate();
            }
        }
        fixtures.clear();
    }

    @Test
    void removalMustRecordAuditAndCannotBeReversedOrOverwritten()
            throws SQLException {
        UUID id = createBlock(false, OffsetDateTime.now().plusDays(2));
        try (Connection connection = app();
             PreparedStatement statement = connection.prepareStatement("""
                     UPDATE public.doctor_availability_blocks
                     SET removed_by = 'doctor' WHERE id = ?
                     """)) {
            statement.setObject(1, id);
            assertEquals(1, statement.executeUpdate());
        }

        OffsetDateTime removedAt;
        try (Connection connection = app();
             PreparedStatement statement = connection.prepareStatement("""
                     SELECT removed_at, removed_by, created_at
                     FROM public.doctor_availability_blocks WHERE id = ?
                     """)) {
            statement.setObject(1, id);
            try (ResultSet result = statement.executeQuery()) {
                assertTrue(result.next());
                removedAt = result.getObject("removed_at", OffsetDateTime.class);
                assertNotNull(removedAt);
                assertEquals("doctor", result.getString("removed_by"));
                OffsetDateTime createdAt = result.getObject(
                        "created_at", OffsetDateTime.class);
                assertFalse(removedAt.isBefore(createdAt));
            }
        }

        try (Connection connection = app()) {
            assertRejected(connection, "UPDATE public.doctor_availability_blocks "
                    + "SET removed_by = NULL WHERE id = '" + id + "'", "23514");
        }
        try (Connection connection = app()) {
            assertRejected(connection, "UPDATE public.doctor_availability_blocks "
                    + "SET removed_by = 'doctor' WHERE id = '" + id + "'", "23514");
        }
        assertEquals(removedAt, getRemovedAt(id));
    }

    @Test
    void cleanupRetainsFutureActiveBlockButRemovesPastExpiredBlock()
            throws SQLException {
        UUID future = createBlock(false, OffsetDateTime.now().plusDays(2));
        UUID past = createBlock(true, OffsetDateTime.now().minusDays(2));
        assertEquals(1, cleanup(12));
        assertTrue(exists(future));
        assertFalse(exists(past));
    }

    @Test
    void cleanupRetainsRecentlyRemovedBlockEvenWhenItsEndIsOld()
            throws SQLException {
        UUID id = createBlock(true, OffsetDateTime.now().minusDays(2));
        try (Connection connection = app();
             PreparedStatement statement = connection.prepareStatement("""
                     UPDATE public.doctor_availability_blocks
                     SET removed_by = 'doctor' WHERE id = ?
                     """)) {
            statement.setObject(1, id);
            assertEquals(1, statement.executeUpdate());
        }
        assertEquals(0, cleanup(12));
        assertTrue(exists(id));
    }

    @Test
    void cleanupRemovesAgedRemovedBlockEvenIfEndTimeIsFuture()
            throws SQLException {
        UUID id = createBlock(false, OffsetDateTime.now().plusDays(2));
        // Database fixture sets historical removal without weakening
        // the runtime role or the trigger for normal operations.
        try (Connection connection = DatabaseTestSupport.openMigratorConnection()) {
            connection.setAutoCommit(false);
            try {
                try (Statement statement = connection.createStatement()) {
                    statement.execute("""
                            ALTER TABLE public.doctor_availability_blocks
                            DISABLE TRIGGER trg_enforce_availability_removal
                            """);
                }
                try (PreparedStatement statement = connection.prepareStatement("""
                        UPDATE public.doctor_availability_blocks
                        SET removed_by = 'doctor',
                            created_at = CURRENT_TIMESTAMP - INTERVAL '14 hours',
                            removed_at = CURRENT_TIMESTAMP - INTERVAL '13 hours'
                        WHERE id = ?
                        """)) {
                    statement.setObject(1, id);
                    assertEquals(1, statement.executeUpdate());
                }
                try (Statement statement = connection.createStatement()) {
                    statement.execute("""
                            ALTER TABLE public.doctor_availability_blocks
                            ENABLE TRIGGER trg_enforce_availability_removal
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
        assertEquals(1, cleanup(12));
        assertFalse(exists(id));
    }

    private Connection app() throws SQLException {
        Connection connection = datasource.getConnection();
        try {
            DatabaseTestSupport.verifyConnection(connection, "pmch_app");
            return connection;
        } catch (SQLException | RuntimeException ex) {
            connection.close();
            throw ex;
        }
    }

    private UUID createBlock(boolean past, OffsetDateTime end)
            throws SQLException {
        UUID id = UUID.randomUUID();
        fixtures.add(id);
        OffsetDateTime start = past ? end.minusHours(1) : end.minusHours(2);
        try (Connection connection = app();
             PreparedStatement statement = connection.prepareStatement("""
                     INSERT INTO public.doctor_availability_blocks
                         (id, doctor_id, start_time, end_time, reason, created_by)
                     VALUES (?, ?, ?, ?, ?, ?)
                     """)) {
            statement.setObject(1, id);
            statement.setString(2, past ? "DOC002" : null);
            statement.setObject(3, start);
            statement.setObject(4, end);
            statement.setString(5, "Dummy automated retention test");
            statement.setString(6, "doctor");
            assertEquals(1, statement.executeUpdate());
        }
        return id;
    }

    private int cleanup(int retentionHours) throws SQLException {
        try (Connection connection = app();
             PreparedStatement statement = connection.prepareStatement("""
                     SELECT public.cleanup_expired_availability_blocks(?)
                     """)) {
            statement.setInt(1, retentionHours);
            try (ResultSet result = statement.executeQuery()) {
                assertTrue(result.next());
                return result.getInt(1);
            }
        }
    }

    private boolean exists(UUID id) throws SQLException {
        try (Connection connection = app();
             PreparedStatement statement = connection.prepareStatement("""
                     SELECT EXISTS (
                         SELECT 1 FROM public.doctor_availability_blocks WHERE id = ?
                     )
                     """)) {
            statement.setObject(1, id);
            try (ResultSet result = statement.executeQuery()) {
                assertTrue(result.next());
                return result.getBoolean(1);
            }
        }
    }

    private OffsetDateTime getRemovedAt(UUID id) throws SQLException {
        try (Connection connection = app();
             PreparedStatement statement = connection.prepareStatement("""
                     SELECT removed_at FROM public.doctor_availability_blocks
                     WHERE id = ?
                     """)) {
            statement.setObject(1, id);
            try (ResultSet result = statement.executeQuery()) {
                assertTrue(result.next());
                return result.getObject(1, OffsetDateTime.class);
            }
        }
    }

    private void assertRejected(Connection connection, String sql, String sqlState)
            throws SQLException {
        connection.setAutoCommit(false);
        try (Statement statement = connection.createStatement()) {
            SQLException ex = assertThrows(SQLException.class,
                    () -> statement.execute(sql));
            assertEquals(sqlState, ex.getSQLState());
        } finally {
            connection.rollback();
        }
    }
}
