
package com.pmch.backend.service;

import org.junit.jupiter.api.Test;

import java.util.Base64;

import static org.junit.jupiter.api.Assertions.*;

class PatientIdGeneratorTests {

    // Fixed dummy key used exclusively for unit testing.
    private static final String TEST_SECRET =
            Base64.getEncoder().encodeToString(new byte[32]);

    private final PatientIdGenerator generator =
            new PatientIdGenerator(TEST_SECRET);

    @Test
    void shouldGenerateDeterministicPatientId() {

        String first = generator.generate(
                "Rahul", "Sharma", "9000000001");

        String second = generator.generate(
                "Rahul", "Sharma", "9000000001");

        assertEquals(first, second);
    }

    @Test
    void shouldGenerateExpectedPatientId() {

        String patientId = generator.generate(
                "Rahul", "Sharma", "9000000001");

        assertEquals("VN1QACCSNTNWHENV", patientId);
    }

    @Test
    void shouldGenerateValidIdFormat() {

        String patientId = generator.generate(
                "Rahul", "Sharma", "9000000001");

        assertEquals(16, patientId.length());

        assertTrue(patientId.matches(
                "[0123456789ABCDEFGHJKMNPQRSTVWXYZ]{16}"
        ));
    }

    @Test
    void shouldNormalizeNameCaseAndWhitespace() {

        String first = generator.generate(
                "Rahul Kumar", "Sharma", "9000000001");

        String second = generator.generate(
                "  RAHUL   KUMAR  ", " sharma ", "9000000001");

        assertEquals(first, second);
    }

    @Test
    void shouldNormalizeMobileNumberFormats() {

        String expected = generator.generate(
                "Rahul", "Sharma", "9000000001");

        String[] mobileFormats = {
                "+919000000001",
                "+91 90000 00001",
                "919000000001",
                "09000000001",
                "90000-00001"
        };

        for (String mobile : mobileFormats) {

            assertEquals(
                    expected,
                    generator.generate("Rahul", "Sharma", mobile)
            );
        }
    }

    @Test
    void shouldGenerateDifferentIdsForDifferentNames() {

        String first = generator.generate(
                "Rahul", "Sharma", "9000000001");

        String second = generator.generate(
                "Priya", "Sharma", "9000000001");

        assertNotEquals(first, second);
    }

    @Test
    void shouldGenerateDifferentIdsForDifferentMobileNumbers() {

        String first = generator.generate(
                "Rahul", "Sharma", "9000000001");

        String second = generator.generate(
                "Rahul", "Sharma", "9000000002");

        assertNotEquals(first, second);
    }

    @Test
    void shouldRejectInvalidMobileNumbers() {

        String[] invalidNumbers = {
                "",
                "12345",
                "1234567890",
                "abcdefghij",
                "90000000011",
                "+449000000001",
                null
        };

        for (String mobile : invalidNumbers) {

            assertThrows(
                    IllegalArgumentException.class,
                    () -> generator.generate(
                            "Rahul", "Sharma", mobile)
            );
        }
    }

    @Test
    void shouldRejectInvalidNames() {

        assertThrows(
                IllegalArgumentException.class,
                () -> generator.generate(
                        "", "Sharma", "9000000001")
        );

        assertThrows(
                IllegalArgumentException.class,
                () -> generator.generate(
                        "Rahul", "   ", "9000000001")
        );

        assertThrows(
                IllegalArgumentException.class,
                () -> generator.generate(
                        null, "Sharma", "9000000001")
        );
    }

    @Test
    void shouldRejectWeakSecretKey() {

        String weakSecret = Base64.getEncoder()
                .encodeToString(new byte[16]);

        assertThrows(
                IllegalArgumentException.class,
                () -> new PatientIdGenerator(weakSecret)
        );
    }

    @Test
    void shouldGenerateDifferentIdsWithDifferentSecrets() {

        byte[] differentKey = new byte[32];
        differentKey[0] = 1;

        PatientIdGenerator anotherGenerator =
                new PatientIdGenerator(
                        Base64.getEncoder()
                                .encodeToString(differentKey)
                );

        assertNotEquals(
                generator.generate(
                        "Rahul", "Sharma", "9000000001"),

                anotherGenerator.generate(
                        "Rahul", "Sharma", "9000000001")
        );
    }
}
