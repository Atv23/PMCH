package com.pmch.backend.repository;

import com.pmch.backend.entity.Appointment;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AppointmentRepository
        extends JpaRepository<Appointment, UUID> {

    boolean existsByAppointmentReference(String reference);

    boolean existsByDoctorIdAndAppointmentTimeAndAppointmentCancelledTimeIsNull(
            String doctorId, OffsetDateTime appointmentTime);

    @Query(value = """
            SELECT *
            FROM public.appointment_requests
            WHERE idempotency_key = :key
            """, nativeQuery = true)
    Optional<Appointment> findByIdempotencyKey(
            @Param("key") UUID key);

    @Modifying
    @Query(value = """
            INSERT INTO public.appointment_requests (
                appointment_id,
                appointment_reference,
                patient_id,
                first_name,
                last_name,
                appointment_time,
                doctor_id,
                idempotency_key
            )
            VALUES (
                :appointmentId,
                :reference,
                :patientId,
                :firstName,
                :lastName,
                :appointmentTime,
                :doctorId,
                :key
            )
            ON CONFLICT DO NOTHING
            """, nativeQuery = true)
    int insertIdempotentAppointment(
            @Param("appointmentId") UUID appointmentId,
            @Param("reference") String reference,
            @Param("patientId") String patientId,
            @Param("firstName") String firstName,
            @Param("lastName") String lastName,
            @Param("appointmentTime") OffsetDateTime appointmentTime,
            @Param("doctorId") String doctorId,
            @Param("key") UUID key);

    @Query(value = """
            SELECT appointment_time
            FROM public.appointment_requests
            WHERE doctor_id = :doctorId
              AND appointment_time >= :startTime
              AND appointment_time < :endTime
              AND appointment_cancelled_time IS NULL
            ORDER BY appointment_time
            """, nativeQuery = true)
    List<Instant> findBookedAppointmentTimes(
            @Param("doctorId") String doctorId,
            @Param("startTime") OffsetDateTime startTime,
            @Param("endTime") OffsetDateTime endTime);

    @Transactional
    @Query(value = """
            SELECT public.cleanup_expired_appointments(:retentionHours)
            """, nativeQuery = true)
    int deleteExpiredReadAppointments(
            @Param("retentionHours") int retentionHours);

    @Query(value = """
            SELECT *
            FROM public.appointment_requests
            WHERE appointment_reference = :reference
            FOR UPDATE
            """, nativeQuery = true)
    Optional<Appointment> findByReferenceForUpdate(@Param("reference") String reference);

    Optional<Appointment> findByAppointmentReference(String reference);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(value = """
            UPDATE public.appointment_requests
            SET appointment_cancelled_time = clock_timestamp(),
                read_status = FALSE
            WHERE appointment_id = :appointmentId
              AND appointment_cancelled_time IS NULL
              AND appointment_time >= clock_timestamp()
                  + (:leadMinutes * INTERVAL '1 minute')
            """, nativeQuery = true)
    int cancelAppointment(
            @Param("appointmentId") UUID appointmentId,
            @Param("leadMinutes") int leadMinutes);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(value = """
            UPDATE public.appointment_requests
            SET old_appointment_time = appointment_time,
                appointment_time = :newAppointmentTime,
                read_status = FALSE
            WHERE appointment_id = :appointmentId
              AND appointment_cancelled_time IS NULL
              AND appointment_time >= clock_timestamp()
                  + (:leadMinutes * INTERVAL '1 minute')
            """, nativeQuery = true)
    int rescheduleAppointment(
            @Param("appointmentId") UUID appointmentId,
            @Param("newAppointmentTime") OffsetDateTime newAppointmentTime,
            @Param("leadMinutes") int leadMinutes);

    @Query(value = """
            SELECT *
            FROM public.appointment_requests
            WHERE appointment_time >= :startTime
              AND appointment_time < :endTime
              AND (:doctorId = 'ALL' OR doctor_id = :doctorId)
              AND (
                  :status = 'ALL'
                  OR (
                      :status = 'REQUESTED'
                      AND appointment_cancelled_time IS NULL
                  )
                  OR (
                      :status = 'CANCELLED'
                      AND appointment_cancelled_time IS NOT NULL
                  )
              )
            ORDER BY appointment_time, doctor_id, appointment_id
            """, nativeQuery = true)
    List<Appointment> findStaffAppointments(
            @Param("startTime") OffsetDateTime startTime,
            @Param("endTime") OffsetDateTime endTime,
            @Param("doctorId") String doctorId,
            @Param("status") String status);
}
