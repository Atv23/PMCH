package db.migration;

import com.pmch.backend.service.AppointmentReferenceGenerator;
import org.flywaydb.core.api.migration.BaseJavaMigration;
import org.flywaydb.core.api.migration.Context;

import java.sql.Connection;
import java.sql.SQLException;
import java.util.UUID;

public final class V16__add_appointment_reference extends BaseJavaMigration {
    @Override
    public void migrate(Context context) throws SQLException {
        Connection connection = context.getConnection();
        if (connection.getAutoCommit()) {
            throw new SQLException("Appointment reference migration requires a transaction");
        }
        // ALTER holds an exclusive lock through commit, including the entire backfill.
        try (var ddl = connection.createStatement()) {
            ddl.execute("""
                    ALTER TABLE public.appointment_requests
                      ADD COLUMN appointment_reference varchar(8) COLLATE "C",
                      ADD CONSTRAINT uq_appointment_reference UNIQUE (appointment_reference),
                      ADD CONSTRAINT chk_appointment_reference CHECK (
                        appointment_reference ~ '^[0123456789ABCDEFGHJKMNPQRSTVWXYZ]{8}$')
                    """);
            backfill(connection);
            ddl.execute("""
                    ALTER TABLE public.appointment_requests
                      ALTER COLUMN appointment_reference SET NOT NULL
                    """);
            ddl.execute("""
                    GRANT INSERT (appointment_reference)
                      ON public.appointment_requests TO pmch_app
                    """);
        }
    }

    private void backfill(Connection connection) throws SQLException {
        try (var select = connection.createStatement();
             var update = connection.prepareStatement("""
                     UPDATE public.appointment_requests SET appointment_reference = ?
                     WHERE appointment_id = ? AND appointment_reference IS NULL
                       AND NOT EXISTS (SELECT FROM public.appointment_requests
                                       WHERE appointment_reference = ?)
                     """)) {
            select.setFetchSize(256);
            try (var rows = select.executeQuery(
                    "SELECT appointment_id FROM public.appointment_requests WHERE appointment_reference IS NULL")) {
                while (rows.next()) {
                    update.setObject(2, rows.getObject(1, UUID.class));
                    for (int attempt = 1; ; attempt++) {
                        String candidate = AppointmentReferenceGenerator.generate();
                        update.setString(1, candidate);
                        update.setString(3, candidate);
                        if (update.executeUpdate() == 1) break;
                        if (attempt == 8) throw new SQLException("Appointment reference backfill exhausted retries");
                    }
                }
            }
        }
    }
}
