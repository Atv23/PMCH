package com.pmch.backend.support;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import org.springframework.mock.env.MockEnvironment;
import org.springframework.context.support.GenericApplicationContext;
import org.springframework.core.io.support.SpringFactoriesLoader;
import org.springframework.context.ApplicationContextInitializer;

import static org.junit.jupiter.api.Assertions.*;

class TestDatabaseSafetyInitializerTests {

    private static final String TEST_DATABASE_URL =
            "jdbc:postgresql://localhost:5432/pmch_test_db";

    private MockEnvironment environment;

    @BeforeEach
    void setUp() {

        environment = new MockEnvironment();

        environment.setActiveProfiles("test");

        environment.setProperty(
                "spring.datasource.url",
                TEST_DATABASE_URL
        );

        environment.setProperty(
                "spring.flyway.url",
                TEST_DATABASE_URL
        );

        environment.setProperty(
                "spring.datasource.username",
                "pmch_app"
        );

        environment.setProperty(
                "spring.flyway.user",
                "pmch_migrator"
        );
    }

    @Test
    void shouldAcceptExpectedTestConfiguration() {

        assertDoesNotThrow(
                () -> TestDatabaseSafetyInitializer
                        .validateConfiguration(environment)
        );
    }

    @ParameterizedTest
    @CsvSource({
            "spring.datasource.url,jdbc:postgresql://localhost:5432/pmch_db",
            "spring.flyway.url,jdbc:postgresql://localhost:5432/pmch_db",
            "spring.datasource.url,jdbc:postgresql://localhost:5432/postgres",
            "spring.flyway.url,jdbc:postgresql://localhost:5432/postgres",
            "spring.datasource.url,jdbc:postgresql://localhost:5433/pmch_test_db",
            "spring.flyway.url,jdbc:postgresql://localhost:5433/pmch_test_db",
            "spring.datasource.url,jdbc:postgresql://example.invalid:5432/pmch_test_db",
            "spring.flyway.url,jdbc:postgresql://example.invalid:5432/pmch_test_db",
            "spring.datasource.url,jdbc:postgresql://localhost:5432/pmch_test_db?user=postgres",
            "spring.flyway.url,jdbc:postgresql://localhost:5432/pmch_test_db?user=postgres",
            "spring.datasource.username,postgres",
            "spring.datasource.username,pmch_migrator",
            "spring.flyway.user,postgres",
            "spring.flyway.user,pmch_app"
    })
    void shouldRejectUnsafeConfiguration(
            String property,
            String value) {

        environment.setProperty(property, value);

        IllegalStateException exception = assertThrows(
                IllegalStateException.class,
                () -> TestDatabaseSafetyInitializer
                        .validateConfiguration(environment)
        );

        assertEquals(
                "Unsafe test database configuration: " + property,
                exception.getMessage()
        );
    }

    @ParameterizedTest
    @CsvSource({
            "spring.datasource.jndi-name,java:comp/env/jdbc/other",
            "spring.datasource.type,example.CustomDataSource",
            "spring.datasource.hikari.jdbc-url,jdbc:postgresql://localhost:5432/pmch_db",
            "spring.datasource.hikari.username,postgres",
            "spring.datasource.hikari.password,dummy",
            "spring.datasource.hikari.data-source-class-name,example.CustomDataSource",
            "spring.datasource.hikari.data-source-jndi,java:comp/env/jdbc/other",
            "spring.datasource.hikari.data-source-properties,dummy",
            "spring.flyway.jdbc-properties,dummy"
    })
    void shouldRejectAlternativeConnectionConfiguration(
            String property,
            String value) {

        environment.setProperty(property, value);

        IllegalStateException exception = assertThrows(
                IllegalStateException.class,
                () -> TestDatabaseSafetyInitializer
                        .validateConfiguration(environment)
        );

        assertEquals(
                "Unsupported test database configuration: " + property,
                exception.getMessage()
        );
    }

    @Test
    void shouldRejectMissingTestProfile() {

        environment.setActiveProfiles();

        assertThrows(
                IllegalStateException.class,
                () -> TestDatabaseSafetyInitializer
                        .validateConfiguration(environment)
        );
    }

    @Test
    void shouldRejectDevelopmentProfile() {

        environment.setActiveProfiles("dev");

        assertThrows(
                IllegalStateException.class,
                () -> TestDatabaseSafetyInitializer
                        .validateConfiguration(environment)
        );
    }

    @Test
    void shouldRejectAdditionalActiveProfiles() {

        environment.setActiveProfiles("test", "dev");

        assertThrows(
                IllegalStateException.class,
                () -> TestDatabaseSafetyInitializer
                        .validateConfiguration(environment)
        );
    }

    @Test
    void shouldRejectMissingDatasourceUrl() {

        MockEnvironment incompleteEnvironment =
                new MockEnvironment();

        incompleteEnvironment.setActiveProfiles("test");

        assertThrows(
                IllegalStateException.class,
                () -> TestDatabaseSafetyInitializer
                        .validateConfiguration(incompleteEnvironment)
        );
    }

    @Test
    void shouldRejectUnsafeConfigurationBeforeCheckingCredentials() {

        environment.setProperty(
                "spring.flyway.url",
                "jdbc:postgresql://localhost:5432/pmch_db"
        );

        try (GenericApplicationContext context =
                     new GenericApplicationContext()) {

            context.setEnvironment(environment);

            IllegalStateException exception = assertThrows(
                    IllegalStateException.class,
                    () -> new TestDatabaseSafetyInitializer()
                            .initialize(context)
            );

            assertEquals(
                    "Unsafe test database configuration: spring.flyway.url",
                    exception.getMessage()
            );
        }
    }

    @Test
    void shouldRejectMissingDatabaseCredentials() {

        try (GenericApplicationContext context =
                     new GenericApplicationContext()) {

            context.setEnvironment(environment);

            IllegalStateException exception = assertThrows(
                    IllegalStateException.class,
                    () -> new TestDatabaseSafetyInitializer()
                            .initialize(context)
            );

            assertEquals(
                    "Required test database credentials are missing for pmch_app",
                    exception.getMessage()
            );
        }
    }

    @Test
    void shouldRegisterSafetyInitializerThroughSpringFactories() {

        assertTrue(
                SpringFactoriesLoader
                        .loadFactoryNames(
                                ApplicationContextInitializer.class,
                                getClass().getClassLoader()
                        )
                        .contains(
                                TestDatabaseSafetyInitializer.class.getName()
                        )
        );
    }
}