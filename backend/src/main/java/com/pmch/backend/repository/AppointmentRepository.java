package com.pmch.backend.repository;

import com.pmch.backend.entity.Appointment;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;

public interface AppointmentRepository
        extends JpaRepository<Appointment, UUID> {

    @Query(value = """
            SELECT *
            FROM public.appointment_requests
            WHERE idempotency_key = :key
            """, nativeQuery = true)
    Optional<Appointment> findByIdempotencyKey(
            @Param("key") UUID key
    );

    @Modifying
    @Query(value = """
            INSERT INTO public.appointment_requests (
                appointment_id,
                patient_id,
                first_name,
                last_name,
                appointment_time,
                doctor_id,
                idempotency_key
            )
            VALUES (
                :appointmentId,
                :patientId,
                :firstName,
                :lastName,
                :appointmentTime,
                :doctorId,
                :key
            )
            ON CONFLICT (idempotency_key) DO NOTHING
            """, nativeQuery = true)
    int insertIdempotentAppointment(
            @Param("appointmentId") UUID appointmentId,
            @Param("patientId") String patientId,
            @Param("firstName") String firstName,
            @Param("lastName") String lastName,
            @Param("appointmentTime") OffsetDateTime appointmentTime,
            @Param("doctorId") String doctorId,
            @Param("key") UUID key
    );

    @Transactional
    @Query(value = """
            SELECT public.cleanup_expired_appointments(:retentionHours)
            """, nativeQuery = true)
    int deleteExpiredReadAppointments(
            @Param("retentionHours") int retentionHours
    );
}