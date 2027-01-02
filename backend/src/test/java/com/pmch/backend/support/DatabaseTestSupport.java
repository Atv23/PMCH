package com.pmch.backend.support;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;

public final class DatabaseTestSupport {

    private static final String TEST_DATABASE = "pmch_test_db";

    // Only the isolated loopback cluster can opt in. Never accept an arbitrary JDBC URL.
    static final String TEST_DATABASE_URL = testDatabaseUrl();

    private static String testDatabaseUrl() {
        if (!"true".equals(System.getenv("PMCCH_ISOLATED_TEST_DB"))) {
            return "jdbc:postgresql://localhost:5432/pmch_test_db";
        }
        String isolated = "jdbc:postgresql://127.0.0.1:55432/pmch_test_db";
        if (!isolated.equals(System.getenv("SPRING_DATASOURCE_URL"))
                || !isolated.equals(System.getenv("SPRING_FLYWAY_URL"))) {
            throw new IllegalStateException("Isolated tests require both explicit loopback URLs");
        }
        return isolated;
    }

    private DatabaseTestSupport() {
    }

    public static Connection openMigratorConnection()
            throws SQLException {

        return openVerifiedConnection(
                "pmch_migrator",
                "FLYWAY_DB_PASSWORD"
        );
    }

    public static Connection openVendorConnection()
            throws SQLException {

        return openVerifiedConnection(
                "pmch_vendor",
                "VENDOR_DB_PASSWORD"
        );
    }

    public static void verifyConnection(
            Connection connection,
            String expectedUser
    ) throws SQLException {

        try (Statement statement = connection.createStatement();
             ResultSet result = statement.executeQuery(
                     "SELECT current_database(), current_user"
             )) {

            if (!result.next()
                    || !TEST_DATABASE.equals(result.getString(1))
                    || !expectedUser.equals(result.getString(2))) {

                throw new IllegalStateException(
                        "Unexpected test database or database account"
                );
            }
        }
    }

    private static Connection openVerifiedConnection(
            String username,
            String passwordVariable
    ) throws SQLException {

        String password = System.getenv(passwordVariable);

        if (password == null || password.isBlank()) {
            throw new IllegalStateException(
                    "Required test environment variable is missing: "
                            + passwordVariable
            );
        }

        Connection connection = DriverManager.getConnection(
                TEST_DATABASE_URL,
                username,
                password
        );

        try {
            verifyConnection(connection, username);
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
}