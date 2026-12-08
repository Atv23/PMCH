
package com.pmch.backend;

import com.pmch.backend.entity.Appointment;
import com.pmch.backend.repository.AppointmentRepository;
import com.pmch.backend.service.AppointmentCleanupService;

import jakarta.persistence.EntityManager;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(properties = "pmch.cleanup.retention-hours=12")
@ActiveProfiles("test")
@Transactional
class AppointmentCleanupTests {

    @Autowired
    private AppointmentRepository appointmentRepository;

    @Autowired
    private AppointmentCleanupService cleanupService;

    @Autowired
    private EntityManager entityManager;

    @Test
    void shouldDeleteOnlyExpiredReadAppointments() {

        UUID unread = createAppointment();
        UUID recentlyRead = createAppointment();
        UUID expired = createAppointment();
        UUID exactBoundary = createAppointment();

        setPickupAge(recentlyRead, 11);
        setPickupAge(expired, 13);
        setPickupAge(exactBoundary, 12);

        cleanupService.cleanupExpiredAppointments();

        assertTrue(appointmentRepository.existsById(unread));

        assertTrue(
                appointmentRepository.existsById(recentlyRead)
        );

        assertFalse(
                appointmentRepository.existsById(expired)
        );

        assertFalse(
                appointmentRepository.existsById(exactBoundary)
        );
    }

    @Test
    void shouldRespectConfiguredRetentionPeriod() {

        UUID first = createAppointment();
        UUID second = createAppointment();

        setPickupAge(first, 13);
        setPickupAge(second, 25);

        appointmentRepository.deleteExpiredReadAppointments(24);

        assertTrue(appointmentRepository.existsById(first));
        assertFalse(appointmentRepository.existsById(second));
    }

    @Test
    void shouldRetainUnreadAppointmentsRegardlessOfAge() {

        UUID unread = createAppointment();

        entityManager.createNativeQuery("""
                UPDATE appointment_requests
                SET created_at =
                    CURRENT_TIMESTAMP - INTERVAL '30 days'
                WHERE appointment_id = :id
                """)
                .setParameter("id", unread)
                .executeUpdate();

        entityManager.clear();

        cleanupService.cleanupExpiredAppointments();

        assertTrue(appointmentRepository.existsById(unread));
    }

    private UUID createAppointment() {

        Appointment appointment = new Appointment(
                "K7M4X9P2R8D6T3W5",
                "Test",
                "Patient",
                OffsetDateTime.now().plusDays(1),
                "DOC001"
        );

        appointmentRepository.saveAndFlush(appointment);

        return appointment.getAppointmentId();
    }

    private void setPickupAge(
            UUID appointmentId,
            int hours) {

        entityManager.flush();

        entityManager.createNativeQuery("""
                ALTER TABLE appointment_requests
                DISABLE TRIGGER trg_appointment_pickup_time
                """).executeUpdate();

        try {

            entityManager.createNativeQuery("""
                    UPDATE appointment_requests
                    SET read_status = TRUE,
                        picked_up_at = CURRENT_TIMESTAMP
                            - (:hours * INTERVAL '1 hour')
                    WHERE appointment_id = :id
                    """)
                    .setParameter("hours", hours)
                    .setParameter("id", appointmentId)
                    .executeUpdate();

        } finally {

            entityManager.createNativeQuery("""
                    ALTER TABLE appointment_requests
                    ENABLE TRIGGER trg_appointment_pickup_time
                    """).executeUpdate();
        }

        entityManager.clear();
    }
}
