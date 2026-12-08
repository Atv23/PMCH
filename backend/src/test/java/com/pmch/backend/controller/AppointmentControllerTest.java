package com.pmch.backend.controller;

import com.pmch.backend.repository.AppointmentRepository;
import com.pmch.backend.service.PatientIdGenerator;

import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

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

    private static final String ENDPOINT =
            "/api/appointments";

    private static final String VALID_REQUEST = """
            {
                "firstName": "Dummy",
                "lastName": "Patient",
                "mobileNumber": "9876543210",
                "appointmentTime": "2027-01-15T10:30:00+05:30",
                "doctorId": "DOC001"
            }
            """;

    @Test
    void shouldSubmitAndPersistAppointment() throws Exception {

        long initialCount = repository.count();

        mockMvc.perform(post(ENDPOINT)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(VALID_REQUEST))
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
                        expectedPatientId.equals(appointment.getPatientId())
                        && "Dummy".equals(appointment.getFirstName())
                        && "Patient".equals(appointment.getLastName())
                        && "DOC001".equals(appointment.getDoctorId())
        ));
    }

    @Test
    void shouldRejectInvalidMobileNumber() throws Exception {

        long initialCount = repository.count();

        mockMvc.perform(post(ENDPOINT)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(VALID_REQUEST.replace(
                                "9876543210", "123"
                        )))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(
                        "Invalid patient name or mobile number."
                ));

        assertEquals(initialCount, repository.count());
    }

    @Test
    void shouldRejectBlankFirstName() throws Exception {

        long initialCount = repository.count();

        mockMvc.perform(post(ENDPOINT)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(VALID_REQUEST.replace(
                                "\"Dummy\"", "\"\""
                        )))
                .andExpect(status().isBadRequest());

        assertEquals(initialCount, repository.count());
    }

    @Test
    void shouldRejectMissingAppointmentTime() throws Exception {

        long initialCount = repository.count();

        mockMvc.perform(post(ENDPOINT)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(VALID_REQUEST.replace(
                                "\"2027-01-15T10:30:00+05:30\"",
                                "null"
                        )))
                .andExpect(status().isBadRequest());

        assertEquals(initialCount, repository.count());
    }

    @Test
    void shouldRejectInvalidAppointmentTime() throws Exception {

        long initialCount = repository.count();

        mockMvc.perform(post(ENDPOINT)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(VALID_REQUEST.replace(
                                "2027-01-15T10:30:00+05:30",
                                "invalid-date"
                        )))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(
                        "Invalid request format."
                ));

        assertEquals(initialCount, repository.count());
    }

    @Test
    void shouldRejectBlankDoctorId() throws Exception {

        long initialCount = repository.count();

        mockMvc.perform(post(ENDPOINT)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(VALID_REQUEST.replace(
                                "\"DOC001\"", "\"\""
                        )))
                .andExpect(status().isBadRequest());

        assertEquals(initialCount, repository.count());
    }

    @Test
    void shouldRejectMalformedJson() throws Exception {

        long initialCount = repository.count();

        mockMvc.perform(post(ENDPOINT)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{invalid-json"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(
                        "Invalid request format."
                ));

        assertEquals(initialCount, repository.count());
    }

    @Test
    void shouldGenerateSamePatientIdForRepeatedSubmissions()
            throws Exception {

        long initialCount = repository.count();

        mockMvc.perform(post(ENDPOINT)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(VALID_REQUEST))
                .andExpect(status().isCreated());

        mockMvc.perform(post(ENDPOINT)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(VALID_REQUEST.replace(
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
}