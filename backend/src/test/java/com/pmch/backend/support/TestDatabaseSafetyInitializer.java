package com.pmch.backend.support;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.Arrays;

import org.springframework.context.ApplicationContextInitializer;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.core.env.Environment;

public final class TestDatabaseSafetyInitializer
        implements ApplicationContextInitializer<ConfigurableApplicationContext> {

    private static final String TEST_DATABASE_URL =
            "jdbc:postgresql://localhost:5432/pmch_test_db";

    @Override
    public void initialize(
            ConfigurableApplicationContext applicationContext) {

        Environment environment = applicationContext.getEnvironment();

        validateConfiguration(environment);

        verifyDatabaseConnection(
                "pmch_app",
                environment.getProperty("spring.datasource.password")
        );

        verifyDatabaseConnection(
                "pmch_migrator",
                environment.getProperty("spring.flyway.password")
        );
    }

    static void validateConfiguration(Environment environment) {

        if (!Arrays.equals(
                environment.getActiveProfiles(),
                new String[]{"test"})) {

            throw new IllegalStateException(
                    "Database integration tests require only the test profile."
            );
        }

        requireProperty(
                environment,
                "spring.datasource.url",
                TEST_DATABASE_URL
        );

        requireProperty(
                environment,
                "spring.flyway.url",
                TEST_DATABASE_URL
        );

        requireProperty(
                environment,
                "spring.datasource.username",
                "pmch_app"
        );

        requireProperty(
                environment,
                "spring.flyway.user",
                "pmch_migrator"
        );

        rejectProperty(environment, "spring.datasource.jndi-name");
        rejectProperty(environment, "spring.datasource.type");
        rejectProperty(environment, "spring.datasource.hikari.jdbc-url");
        rejectProperty(environment, "spring.datasource.hikari.username");
        rejectProperty(environment, "spring.datasource.hikari.password");
        rejectProperty(environment, "spring.datasource.hikari.data-source-class-name");
        rejectProperty(environment, "spring.datasource.hikari.data-source-jndi");
        rejectProperty(environment, "spring.datasource.hikari.data-source-properties");
        rejectProperty(environment, "spring.flyway.jdbc-properties");
    }

    private static void rejectProperty(
            Environment environment,
            String property) {

        if (environment.containsProperty(property)) {

            throw new IllegalStateException(
                    "Unsupported test database configuration: " + property
            );
        }
    }

    private static void requireProperty(
            Environment environment,
            String property,
            String expectedValue) {

        if (!expectedValue.equals(environment.getProperty(property))) {

            throw new IllegalStateException(
                    "Unsafe test database configuration: " + property
            );
        }
    }

    private static void verifyDatabaseConnection(
            String username,
            String password) {

        if (password == null || password.isBlank()) {

            throw new IllegalStateException(
                    "Required test database credentials are missing for "
                            + username
            );
        }

        try (Connection connection = DriverManager.getConnection(
                TEST_DATABASE_URL,
                username,
                password)) {

            connection.setReadOnly(true);

            DatabaseTestSupport.verifyConnection(
                    connection,
                    username
            );

        } catch (SQLException | RuntimeException exception) {

            throw new IllegalStateException(
                    "Test database safety verification failed for "
                            + username
            );
        }
    }
}