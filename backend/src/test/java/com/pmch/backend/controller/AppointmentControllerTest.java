package com.pmch.backend.controller;

import com.pmch.backend.config.AppointmentProperties;
import com.pmch.backend.repository.AppointmentRepository;
import com.pmch.backend.service.PatientIdGenerator;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.OffsetDateTime;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class AppointmentControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AppointmentRepository repository;

    @Autowired
    private PatientIdGenerator generator;

    @Autowired
    private AppointmentProperties properties;

    private static final String ENDPOINT =
            "/api/appointments";

    private String validRequest;
    private String validAppointmentTime;

    @BeforeEach
    void setUp() {

        LocalDate appointmentDate =
                LocalDate.now(properties.timezone())
                        .plusDays(1);

        validAppointmentTime = appointmentDate
                .atTime(properties.consultationStart())
                .atZone(properties.timezone())
                .toOffsetDateTime()
                .toString();

        validRequest = """
                {
                    "firstName": "Dummy",
                    "lastName": "Patient",
                    "mobileNumber": "9876543210",
                    "appointmentTime": "%s",
                    "doctorId": "DOC001"
                }
                """.formatted(validAppointmentTime);
    }

    private String withAppointmentTime(
            String appointmentTime) {

        return validRequest.replace(
                validAppointmentTime,
                appointmentTime
        );
    }

    private void assertRejectedWithoutInsert(
            String request,
            String expectedMessage) throws Exception {

        long initialCount = repository.count();

        var result = mockMvc.perform(post(ENDPOINT)
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(request))
                .andExpect(status().isBadRequest());

        if (expectedMessage != null) {
            result.andExpect(
                    jsonPath("$.message")
                            .value(expectedMessage)
            );
        }

        assertEquals(initialCount, repository.count());
    }

    @Test
    void shouldSubmitAndPersistAppointment() throws Exception {

        long initialCount = repository.count();

        mockMvc.perform(post(ENDPOINT)
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validRequest))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.appointmentId").isNotEmpty())
                .andExpect(jsonPath("$.message").value(
                        "Appointment request submitted successfully."
                ))
                .andExpect(jsonPath("$.mobileNumber").doesNotExist())
                .andExpect(jsonPath("$.patientId").doesNotExist())
                .andExpect(jsonPath("$.firstName").doesNotExist())
                .andExpect(jsonPath("$.lastName").doesNotExist())
                .andExpect(jsonPath("$.readStatus").doesNotExist());

        assertEquals(initialCount + 1, repository.count());

        String expectedPatientId = generator.generate(
                "Dummy",
                "Patient",
                "9876543210"
        );

        assertTrue(repository.findAll().stream().anyMatch(
                appointment ->
                        expectedPatientId.equals(
                                appointment.getPatientId()
                        )
                        && "Dummy".equals(
                                appointment.getFirstName()
                        )
                        && "Patient".equals(
                                appointment.getLastName()
                        )
                        && "DOC001".equals(
                                appointment.getDoctorId()
                        )
        ));
    }

    @Test
    void shouldRejectInvalidMobileNumber() throws Exception {

        assertRejectedWithoutInsert(
                validRequest.replace(
                        "9876543210", "123"
                ),
                "Invalid patient name or mobile number."
        );
    }

    @Test
    void shouldRejectBlankFirstName() throws Exception {

        assertRejectedWithoutInsert(
                validRequest.replace(
                        "\"Dummy\"", "\"\""
                ),
                null
        );
    }

    @Test
    void shouldRejectMissingAppointmentTime() throws Exception {

        assertRejectedWithoutInsert(
                validRequest.replace(
                        "\"" + validAppointmentTime + "\"",
                        "null"
                ),
                null
        );
    }

    @Test
    void shouldRejectInvalidAppointmentTime() throws Exception {

        assertRejectedWithoutInsert(
                withAppointmentTime("invalid-date"),
                "Invalid request format."
        );
    }

    @Test
    void shouldRejectBlankDoctorId() throws Exception {

        assertRejectedWithoutInsert(
                validRequest.replace(
                        "\"DOC001\"", "\"\""
                ),
                null
        );
    }

    @Test
    void shouldRejectMalformedJson() throws Exception {

        assertRejectedWithoutInsert(
                "{invalid-json",
                "Invalid request format."
        );
    }

    @Test
    void shouldGenerateSamePatientIdForRepeatedSubmissions()
            throws Exception {

        long initialCount = repository.count();

        mockMvc.perform(post(ENDPOINT)
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validRequest))
                .andExpect(status().isCreated());

        mockMvc.perform(post(ENDPOINT)
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validRequest.replace(
                                "9876543210",
                                "+91 98765 43210"
                        )))
                .andExpect(status().isCreated());

        assertEquals(initialCount + 2, repository.count());

        String expectedPatientId = generator.generate(
                "Dummy",
                "Patient",
                "9876543210"
        );

        long matchingRequests = repository.findAll().stream()
                .filter(appointment ->
                        expectedPatientId.equals(
                                appointment.getPatientId()
                        ))
                .count();

        assertTrue(matchingRequests >= 2);
    }

    @Test
    void shouldRejectUnknownDoctor() throws Exception {

        assertRejectedWithoutInsert(
                validRequest.replace(
                        "DOC001", "UNKNOWN"
                ),
                "Please select a valid doctor."
        );
    }

    @Test
    void shouldRejectInvalidPatientName() throws Exception {

        assertRejectedWithoutInsert(
                validRequest.replace(
                        "Dummy", "Dummy123"
                ),
                "Invalid patient name."
        );
    }

    @Test
    void shouldRejectPastAppointment() throws Exception {

        String pastTime = OffsetDateTime
                .now(properties.timezone())
                .minusDays(1)
                .toString();

        assertRejectedWithoutInsert(
                withAppointmentTime(pastTime),
                "Please select a later appointment time."
        );
    }

    @Test
    void shouldRejectAppointmentBeyondBookingLimit()
            throws Exception {

        String futureTime = LocalDate
                .now(properties.timezone())
                .plusDays(
                        properties.maximumAdvanceBookingDays() + 1L
                )
                .atTime(properties.consultationStart())
                .atZone(properties.timezone())
                .toOffsetDateTime()
                .toString();

        assertRejectedWithoutInsert(
                withAppointmentTime(futureTime),
                "Appointment date is outside the permitted booking period."
        );
    }

    @Test
    void shouldRejectAppointmentAtConsultationEnd()
            throws Exception {

        String invalidTime = LocalDate
                .now(properties.timezone())
                .plusDays(1)
                .atTime(properties.consultationEnd())
                .atZone(properties.timezone())
                .toOffsetDateTime()
                .toString();

        assertRejectedWithoutInsert(
                withAppointmentTime(invalidTime),
                "Please select a valid consultation time slot."
        );
    }

    @Test
    void shouldRejectAppointmentOutsideSlotInterval()
            throws Exception {

        String invalidTime = LocalDate
                .now(properties.timezone())
                .plusDays(1)
                .atTime(properties.consultationStart())
                .plusSeconds(30)
                .atZone(properties.timezone())
                .toOffsetDateTime()
                .toString();

        assertRejectedWithoutInsert(
                withAppointmentTime(invalidTime),
                "Please select a valid consultation time slot."
        );
    }
    @Test
    void shouldReturnSameAppointmentForRepeatedSubmission()
            throws Exception {

        String key = UUID.randomUUID().toString();
        long initialCount = repository.count();

        String firstResponse = mockMvc.perform(post(ENDPOINT)
                        .header("Idempotency-Key", key)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validRequest))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();

        String retryResponse = mockMvc.perform(post(ENDPOINT)
                        .header("Idempotency-Key", key)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validRequest))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();

        assertEquals(firstResponse, retryResponse);
        assertEquals(initialCount + 1, repository.count());
    }

    @Test
    void shouldRejectConflictingSubmissionKey()
            throws Exception {

        String key = UUID.randomUUID().toString();
        long initialCount = repository.count();

        mockMvc.perform(post(ENDPOINT)
                        .header("Idempotency-Key", key)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validRequest))
                .andExpect(status().isCreated());

        mockMvc.perform(post(ENDPOINT)
                        .header("Idempotency-Key", key)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validRequest.replace("Dummy", "Another")))
                .andExpect(status().isConflict());

        assertEquals(initialCount + 1, repository.count());
    }

    @Test
    void shouldRejectMissingSubmissionKey()
            throws Exception {

        long initialCount = repository.count();

        mockMvc.perform(post(ENDPOINT)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validRequest))
                .andExpect(status().isBadRequest());

        assertEquals(initialCount, repository.count());
    }
}
