package com.pmch.backend.controller;

import com.jayway.jsonpath.JsonPath;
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
    @Autowired private MockMvc mockMvc;
    @Autowired private AppointmentRepository repository;
    @Autowired private PatientIdGenerator generator;
    @Autowired private AppointmentProperties properties;
    private static final String ENDPOINT = "/api/appointments";
    private String validRequest;
    private String validAppointmentTime;

    @BeforeEach
    void setUp() {
        LocalDate date = LocalDate.now(properties.timezone()).plusDays(1);
        validAppointmentTime = date
                .atTime(properties.consultationStartFor(date))
                .atZone(properties.timezone()).toOffsetDateTime().toString();
        validRequest = """
                {"firstName":"Dummy","lastName":"Patient",
                 "mobileNumber":"9876543210","appointmentTime":"%s",
                 "doctorId":"DOC001"}
                """.formatted(validAppointmentTime);
    }

    private String withAppointmentTime(String time) {
        return validRequest.replace(validAppointmentTime, time);
    }

    private String postValid(String body, String key) throws Exception {
        return mockMvc.perform(post(ENDPOINT)
                        .header("Idempotency-Key", key)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
    }

    private void assertRejectedWithoutInsert(String body, String expectedMessage)
            throws Exception {
        long before = repository.count();
        var result = mockMvc.perform(post(ENDPOINT)
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest());
        if (expectedMessage != null) {
            result.andExpect(jsonPath("$.message").value(expectedMessage));
        }
        assertEquals(before, repository.count());
    }

    @Test void shouldSubmitAndPersistAppointment() throws Exception {
        long before = repository.count();
        String response = postValid(validRequest, UUID.randomUUID().toString());
        UUID id = UUID.fromString(JsonPath.read(response, "$.appointmentId"));
        assertEquals("Appointment request submitted successfully.",
                (String) JsonPath.read(response, "$.message"));
        assertEquals(2, ((java.util.Map<?, ?>) JsonPath.read(response, "$")).size(),
                "Response must not expose patient data");
        var saved = repository.findById(id).orElseThrow();
        assertEquals(before + 1, repository.count());
        assertEquals(generator.generate("Dummy", "Patient", "9876543210"),
                saved.getPatientId());
        assertEquals("Dummy", saved.getFirstName());
        assertEquals("Patient", saved.getLastName());
        assertEquals("DOC001", saved.getDoctorId());
        assertEquals(OffsetDateTime.parse(validAppointmentTime).toInstant(),
                saved.getAppointmentTime().toInstant());
        assertFalse(saved.isReadStatus());
        assertNull(saved.getPickedUpAt());
    }

    @Test void shouldRejectInvalidMobileNumber() throws Exception {
        assertRejectedWithoutInsert(validRequest.replace("9876543210", "123"),
                "Invalid patient name or mobile number.");
    }

    @Test void shouldRejectBlankFirstName() throws Exception {
        assertRejectedWithoutInsert(validRequest.replace("\"Dummy\"", "\"\""), null);
    }

    @Test void shouldRejectMissingAppointmentTime() throws Exception {
        assertRejectedWithoutInsert(validRequest.replace(
                "\"" + validAppointmentTime + "\"", "null"), null);
    }

    @Test void shouldRejectInvalidAppointmentTime() throws Exception {
        assertRejectedWithoutInsert(withAppointmentTime("invalid-date"),
                "Invalid request format.");
    }

    @Test void shouldRejectBlankDoctorId() throws Exception {
        assertRejectedWithoutInsert(validRequest.replace("\"DOC001\"", "\"\""), null);
    }

    @Test void shouldRejectMalformedJson() throws Exception {
        assertRejectedWithoutInsert("{invalid-json", "Invalid request format.");
    }

    @Test void shouldGenerateSamePatientIdForRepeatedSubmissions() throws Exception {
        long before = repository.count();
        String firstResponse = postValid(validRequest, UUID.randomUUID().toString());
        String secondResponse = postValid(
                validRequest.replace("9876543210", "+91 98765 43210")
                        .replace("DOC001", "DOC002"),
                UUID.randomUUID().toString());
        String firstId = JsonPath.read(firstResponse, "$.appointmentId");
        String secondId = JsonPath.read(secondResponse, "$.appointmentId");
        assertNotEquals(firstId, secondId);
        assertEquals(before + 2, repository.count());
        var a = repository.findById(UUID.fromString(firstId)).orElseThrow();
        var b = repository.findById(UUID.fromString(secondId)).orElseThrow();
        assertEquals(a.getPatientId(), b.getPatientId());
    }

    @Test void shouldRejectUnknownDoctor() throws Exception {
        assertRejectedWithoutInsert(validRequest.replace("DOC001", "UNKNOWN"),
                "Please select a valid doctor.");
    }

    @Test void shouldRejectInvalidPatientName() throws Exception {
        assertRejectedWithoutInsert(validRequest.replace("Dummy", "Dummy123"),
                "Invalid patient name.");
    }

    @Test void shouldRejectPastAppointment() throws Exception {
        assertRejectedWithoutInsert(withAppointmentTime(
                OffsetDateTime.now(properties.timezone()).minusDays(1).toString()),
                "Please select a later appointment time.");
    }

    @Test void shouldRejectAppointmentBeyondBookingLimit() throws Exception {
        LocalDate future = LocalDate.now(properties.timezone()).plusDays(
                properties.maximumAdvanceBookingDays() + 1L);
        assertRejectedWithoutInsert(withAppointmentTime(future
                .atTime(properties.consultationStartFor(future))
                .atZone(properties.timezone()).toOffsetDateTime().toString()),
                "Appointment date is outside the permitted booking period.");
    }

    @Test void shouldRejectAppointmentAtConsultationEnd() throws Exception {
        LocalDate date = LocalDate.now(properties.timezone()).plusDays(1);
        assertRejectedWithoutInsert(withAppointmentTime(date
                .atTime(properties.consultationEndFor(date))
                .atZone(properties.timezone()).toOffsetDateTime().toString()),
                "Please select a valid consultation time slot.");
    }

    @Test void shouldRejectAppointmentOutsideSlotInterval() throws Exception {
        LocalDate date = LocalDate.now(properties.timezone()).plusDays(1);
        assertRejectedWithoutInsert(withAppointmentTime(date
                .atTime(properties.consultationStartFor(date)).plusSeconds(30)
                .atZone(properties.timezone()).toOffsetDateTime().toString()),
                "Please select a valid consultation time slot.");
    }

    @Test void shouldReturnSameAppointmentForRepeatedSubmission() throws Exception {
        String key = UUID.randomUUID().toString();
        long before = repository.count();
        String first = postValid(validRequest, key);
        assertEquals(first, postValid(validRequest, key));
        assertEquals(before + 1, repository.count());
    }

    @Test void shouldRejectConflictingSubmissionKey() throws Exception {
        String key = UUID.randomUUID().toString();
        long before = repository.count();
        postValid(validRequest, key);
        mockMvc.perform(post(ENDPOINT)
                .header("Idempotency-Key", key)
                .contentType(MediaType.APPLICATION_JSON)
                .content(validRequest.replace("Dummy", "Another")))
                .andExpect(status().isConflict());
        assertEquals(before + 1, repository.count());
    }

    @Test void shouldRejectMissingSubmissionKey() throws Exception {
        long before = repository.count();
        mockMvc.perform(post(ENDPOINT)
                .contentType(MediaType.APPLICATION_JSON)
                .content(validRequest))
                .andExpect(status().isBadRequest());
        assertEquals(before, repository.count());
    }

    @Test void shouldRejectInvalidSubmissionKey() throws Exception {
        long before = repository.count();
        mockMvc.perform(post(ENDPOINT)
                .header("Idempotency-Key", "not-a-uuid")
                .contentType(MediaType.APPLICATION_JSON)
                .content(validRequest))
                .andExpect(status().isBadRequest());
        assertEquals(before, repository.count());
    }
}
