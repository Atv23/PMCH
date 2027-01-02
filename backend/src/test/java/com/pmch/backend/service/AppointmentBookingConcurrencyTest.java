package com.pmch.backend.service;

import com.pmch.backend.config.AppointmentProperties;
import com.pmch.backend.dto.AppointmentRequest;
import com.pmch.backend.entity.Appointment;
import com.pmch.backend.exception.AppointmentSlotUnavailableException;
import com.pmch.backend.repository.AppointmentRepository;
import com.pmch.backend.support.DatabaseTestSupport;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.time.LocalDate;
import java.util.UUID;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.mockStatic;

@SpringBootTest
@ActiveProfiles("test")
class AppointmentBookingConcurrencyTest {
    @Autowired AppointmentService service;
    @Autowired StaffDashboardService dashboard;
    @Autowired AppointmentRepository repository;
    @Autowired AppointmentProperties properties;
    private final UUID first = UUID.randomUUID();
    private final UUID second = UUID.randomUUID();

    private AppointmentRequest request(String doctor) {
        var date = LocalDate.now(properties.timezone()).plusDays(1);
        var time = date.atTime(properties.consultationStartFor(date)).atZone(properties.timezone());
        return new AppointmentRequest("Dummy", "Concurrent", "9876543210", time.toOffsetDateTime(), doctor);
    }

    @AfterEach
    void cleanup() throws Exception {
        try (var db = DatabaseTestSupport.openMigratorConnection();
             var delete = db.prepareStatement("DELETE FROM public.appointment_requests WHERE idempotency_key IN (?, ?)")) {
            delete.setObject(1, first);
            delete.setObject(2, second);
            delete.executeUpdate();
        }
    }

    @Test
    void retriesReferenceConflictWithoutChangingExistingBooking() {
        var original = service.submitAppointment(request("DOC001"), first);
        String replacement = AppointmentReferenceGenerator.generate();
        try (var forced = mockStatic(AppointmentReferenceGenerator.class)) {
            forced.when(AppointmentReferenceGenerator::generate)
                    .thenReturn(original.getAppointmentReference(), replacement);
            var booked = service.submitAppointment(request("DOC002"), second);
            assertEquals(replacement, booked.getAppointmentReference());
            assertNotEquals(original.getAppointmentId(), booked.getAppointmentId());
            assertEquals(replacement, service.submitAppointment(request("DOC002"), second).getAppointmentReference());
            forced.verify(AppointmentReferenceGenerator::generate, org.mockito.Mockito.times(2));
        }
        assertEquals(original.getAppointmentReference(),
                repository.findByIdempotencyKey(first).orElseThrow().getAppointmentReference());
        var day = original.getAppointmentTime().atZoneSameInstant(properties.timezone()).toLocalDate();
        var rows = dashboard.getAppointments(day, "ALL", "REQUESTED");
        assertTrue(rows.stream().anyMatch(row -> "DOC001".equals(row.doctorId())
                && original.getAppointmentReference().equals(row.appointmentReference())
                && original.getPatientId().equals(row.patientId())));
        assertTrue(rows.stream().anyMatch(row -> "DOC002".equals(row.doctorId())
                && replacement.equals(row.appointmentReference())));
    }

    private Appointment submit(CyclicBarrier ready, UUID key) throws Exception {
        var input = request("DOC001");
        ready.await(10, TimeUnit.SECONDS);
        try {
            return service.submitAppointment(input, key);
        } catch (AppointmentSlotUnavailableException occupied) {
            return null;
        }
    }

    // Independent worker threads enter the proxied service in separate transactions.
    private Appointment[] race(UUID other) throws Exception {
        var ready = new CyclicBarrier(2);
        try (var workers = Executors.newFixedThreadPool(2)) {
            var a = workers.submit(() -> submit(ready, first));
            var b = workers.submit(() -> submit(ready, other));
            return new Appointment[]{a.get(20, TimeUnit.SECONDS), b.get(20, TimeUnit.SECONDS)};
        }
    }

    @Test
    void simultaneousRetriesReturnTheSameStoredReference() throws Exception {
        var results = race(first);
        assertNotNull(results[0]);
        assertNotNull(results[1]);
        assertEquals(results[0].getAppointmentId(), results[1].getAppointmentId());
        assertEquals(results[0].getAppointmentReference(), results[1].getAppointmentReference());
        assertEquals(results[0].getAppointmentReference(),
                repository.findByIdempotencyKey(first).orElseThrow().getAppointmentReference());
    }

    @Test
    void competingKeysCannotClaimTheSameSlot() throws Exception {
        var results = race(second);
        assertNotEquals(results[0] == null, results[1] == null);
        assertNotEquals(repository.findByIdempotencyKey(first).isPresent(),
                repository.findByIdempotencyKey(second).isPresent());
    }
}
