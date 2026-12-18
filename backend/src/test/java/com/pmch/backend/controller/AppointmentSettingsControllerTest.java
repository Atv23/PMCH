package com.pmch.backend.controller;

import com.pmch.backend.config.AppointmentProperties;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.time.format.DateTimeFormatter;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
        "pmch.appointment.timezone=Asia/Kolkata",
        "pmch.appointment.consultation-start=08:30",
        "pmch.appointment.consultation-end=17:30",
        "pmch.appointment.sunday-consultation-start=11:00",
        "pmch.appointment.sunday-consultation-end=13:00",
        "pmch.appointment.slot-interval-minutes=20",
        "pmch.appointment.minimum-lead-time-minutes=120",
        "pmch.appointment.maximum-advance-booking-days=45"
})
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AppointmentSettingsControllerTest {
    @Autowired private MockMvc mockMvc;
    @Autowired private AppointmentProperties properties;
    private static final String ENDPOINT = "/api/appointments/settings";
    private static final DateTimeFormatter TIME_FORMAT =
            DateTimeFormatter.ofPattern("HH:mm");

    @Test void shouldReturnAppointmentSettings() throws Exception {
        mockMvc.perform(get(ENDPOINT))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.timezone").value(properties.timezone().getId()))
                .andExpect(jsonPath("$.consultationStart").value(
                        properties.consultationStart().format(TIME_FORMAT)))
                .andExpect(jsonPath("$.consultationEnd").value(
                        properties.consultationEnd().format(TIME_FORMAT)))
                .andExpect(jsonPath("$.sundayConsultationStart").value(
                        properties.sundayConsultationStart().format(TIME_FORMAT)))
                .andExpect(jsonPath("$.sundayConsultationEnd").value(
                        properties.sundayConsultationEnd().format(TIME_FORMAT)))
                .andExpect(jsonPath("$.slotIntervalMinutes").value(
                        properties.slotIntervalMinutes()))
                .andExpect(jsonPath("$.minimumLeadTimeMinutes").value(
                        properties.minimumLeadTimeMinutes()))
                .andExpect(jsonPath("$.maximumAdvanceBookingDays").value(
                        properties.maximumAdvanceBookingDays()));
    }

    @Test void shouldReturnOverriddenConfiguration() throws Exception {
        mockMvc.perform(get(ENDPOINT))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.timezone").value("Asia/Kolkata"))
                .andExpect(jsonPath("$.consultationStart").value("08:30"))
                .andExpect(jsonPath("$.consultationEnd").value("17:30"))
                .andExpect(jsonPath("$.sundayConsultationStart").value("11:00"))
                .andExpect(jsonPath("$.sundayConsultationEnd").value("13:00"))
                .andExpect(jsonPath("$.slotIntervalMinutes").value(20))
                .andExpect(jsonPath("$.minimumLeadTimeMinutes").value(120))
                .andExpect(jsonPath("$.maximumAdvanceBookingDays").value(45));
    }

    @Test void shouldExposeOnlyPublicAppointmentSettings() throws Exception {
        mockMvc.perform(get(ENDPOINT))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(9))
                .andExpect(jsonPath("$.password").doesNotExist())
                .andExpect(jsonPath("$.secret").doesNotExist())
                .andExpect(jsonPath("$.patientIdSecret").doesNotExist())
                .andExpect(jsonPath("$.datasource").doesNotExist())
                .andExpect(jsonPath("$.mobileNumber").doesNotExist())
                .andExpect(jsonPath("$.patientId").doesNotExist());
    }

    @Test void shouldReturnOnlyApprovedDoctors() throws Exception {
        mockMvc.perform(get(ENDPOINT))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.doctors.length()").value(2))
                .andExpect(jsonPath("$.doctors[0].length()").value(3))
                .andExpect(jsonPath("$.doctors[0].id").value("DOC001"))
                .andExpect(jsonPath("$.doctors[0].name").value("Dr. Pragya Pandey"))
                .andExpect(jsonPath("$.doctors[0].specialization")
                        .value("Obstetrics and Gynaecology"))
                .andExpect(jsonPath("$.doctors[1].length()").value(3))
                .andExpect(jsonPath("$.doctors[1].id").value("DOC002"))
                .andExpect(jsonPath("$.doctors[1].name").value("Dr. Madhukar Pandey"))
                .andExpect(jsonPath("$.doctors[1].specialization").value("Paediatrics"));
    }

    @Test void shouldPreventCachingOfAppointmentSettings() throws Exception {
        mockMvc.perform(get(ENDPOINT))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store"));
    }

    @Test void shouldBindOverriddenConfigurationProperties() {
        assertEquals("Asia/Kolkata", properties.timezone().getId());
        assertEquals("08:30", properties.consultationStart().format(TIME_FORMAT));
        assertEquals("17:30", properties.consultationEnd().format(TIME_FORMAT));
        assertEquals("11:00", properties.sundayConsultationStart().format(TIME_FORMAT));
        assertEquals("13:00", properties.sundayConsultationEnd().format(TIME_FORMAT));
        assertEquals(20, properties.slotIntervalMinutes());
        assertEquals(120, properties.minimumLeadTimeMinutes());
        assertEquals(45, properties.maximumAdvanceBookingDays());
    }
}
