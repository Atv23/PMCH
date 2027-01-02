package com.pmch.backend;

import com.pmch.backend.support.DatabaseTestSupport;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.sql.Statement;

import static org.junit.jupiter.api.Assertions.*;

// Requires a fresh disposable cluster with the roles and schema grants from docs/psql.md.
// This upgrade fixture must never run against the shared regression database.
@EnabledIfEnvironmentVariable(named = "PMCCH_EMPTY_UPGRADE_DB", matches = "true")
class AppointmentReferenceMigrationTest {
    private static final String URL = "jdbc:postgresql://127.0.0.1:55432/pmch_test_db";

    @Test
    void upgradesRetainedRequestsAndProtectsReferences() throws SQLException {
        assertEquals(URL, System.getenv("SPRING_DATASOURCE_URL"));
        assertEquals(URL, System.getenv("SPRING_FLYWAY_URL"));
        String password = System.getenv("FLYWAY_DB_PASSWORD");
        try (Connection owner = DriverManager.getConnection(URL, "pmch_migrator", password);
             Connection app = DriverManager.getConnection(URL, "pmch_app", System.getenv("DB_PASSWORD"));
             Connection vendor = DriverManager.getConnection(URL, "pmch_vendor", System.getenv("VENDOR_DB_PASSWORD"));
             Statement sql = owner.createStatement();
             Statement runtime = app.createStatement();
             Statement external = vendor.createStatement()) {
            DatabaseTestSupport.verifyConnection(owner, "pmch_migrator");
            DatabaseTestSupport.verifyConnection(app, "pmch_app");
            DatabaseTestSupport.verifyConnection(vendor, "pmch_vendor");
            assertEquals("0", scalar(sql, "SELECT count(*) FROM pg_class WHERE relnamespace = 'public'::regnamespace"));
            Flyway.configure().dataSource(URL, "pmch_migrator", password).target("15").load().migrate();
            sql.execute("""
                    INSERT INTO public.appointment_requests
                        (patient_id, first_name, last_name, appointment_time, doctor_id)
                    SELECT 'K7M4X9P2R8D6T3W5', 'Dummy', 'Upgrade', now() + n * interval '1 hour', 'DOC001'
                    FROM generate_series(1, 300) n
                    """);
            String acknowledge = "SELECT vendor.acknowledge_appointment(appointment_id) FROM vendor.appointment_requests WHERE NOT read_status LIMIT 1";
            external.execute(acknowledge);
            String snapshot = "SELECT jsonb_agg(to_jsonb(a) - 'appointment_reference' ORDER BY appointment_id) FROM public.appointment_requests a";
            String before = scalar(sql, snapshot);
            String view = "SELECT pg_get_viewdef('vendor.appointment_requests'::regclass)";
            String definition = scalar(sql, view);
            var flyway = Flyway.configure().dataSource(URL, "pmch_migrator", password).target("16").load();
            assertEquals(1, flyway.migrate().migrationsExecuted);
            assertEquals(before, scalar(sql, snapshot));
            assertEquals(definition, scalar(sql, view));
            assertEquals("300", scalar(runtime, """
                    SELECT count(DISTINCT appointment_reference) FROM public.appointment_requests
                    WHERE appointment_reference ~ '^[0123456789ABCDEFGHJKMNPQRSTVWXYZ]{8}$'
                    """));
            assertEquals("0", scalar(external, """
                    SELECT count(*) FROM information_schema.columns WHERE table_schema = 'vendor'
                    AND table_name = 'appointment_requests' AND column_name = 'appointment_reference'
                    """));
            rejected(external, "SELECT appointment_reference FROM public.appointment_requests", "42501");
            rejected(runtime, "UPDATE public.appointment_requests SET appointment_reference = '00000000' WHERE false", "42501");
            String insert = """
                    INSERT INTO public.appointment_requests
                    (appointment_id, patient_id, first_name, last_name, appointment_time, doctor_id, appointment_reference)
                    VALUES (gen_random_uuid(), 'K7M4X9P2R8D6T3W5', 'Dummy', 'Insert', now() - interval '1 hour', 'DOC002',
                    """;
            rejected(runtime, insert + "NULL)", "23502");
            for (String invalid : new String[]{"1234567", "1234567I", "1234567L", "1234567O", "1234567U", "abc12345", "1234-567"}) {
                rejected(runtime, insert + "'" + invalid + "')", "23514");
            }
            rejected(runtime, insert + "'123456789')", "22001");
            rejected(runtime, insert + "(SELECT appointment_reference FROM public.appointment_requests LIMIT 1))", "23505");
            assertEquals(1, runtime.executeUpdate(insert + "'K7M4X9P2')"));
            external.execute(acknowledge);
            assertEquals("2", scalar(sql, "SELECT count(*) FROM public.appointment_requests WHERE read_status"));
            assertEquals(0, flyway.migrate().migrationsExecuted);
        }
    }

    private static String scalar(Statement statement, String sql) throws SQLException {
        try (var rows = statement.executeQuery(sql)) {
            assertTrue(rows.next());
            return rows.getString(1);
        }
    }

    private static void rejected(Statement statement, String sql, String state) {
        assertEquals(state, assertThrows(SQLException.class, () -> statement.execute(sql)).getSQLState());
    }
}
