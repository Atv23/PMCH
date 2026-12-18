package com.pmch.backend.repository;

import com.pmch.backend.entity.DoctorAvailabilityBlock;

import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface DoctorAvailabilityBlockRepository
        extends Repository<DoctorAvailabilityBlock, UUID> {

    DoctorAvailabilityBlock save(DoctorAvailabilityBlock block);

    Optional<DoctorAvailabilityBlock> findById(UUID id);

    @Query(value = """
            SELECT *
            FROM public.doctor_availability_blocks
            WHERE removed_at IS NULL
              AND start_time < :endTime
              AND end_time > :startTime
            ORDER BY start_time, end_time, id
            """, nativeQuery = true)
    List<DoctorAvailabilityBlock> findActiveBlocks(
            @Param("startTime") OffsetDateTime startTime,
            @Param("endTime") OffsetDateTime endTime);

    @Query(value = """
            SELECT *
            FROM public.doctor_availability_blocks
            WHERE removed_at IS NULL
              AND (doctor_id = :doctorId OR doctor_id IS NULL)
              AND start_time < :endTime
              AND end_time > :startTime
            ORDER BY start_time, end_time, id
            """, nativeQuery = true)
    List<DoctorAvailabilityBlock> findActiveBlocksForDoctor(
            @Param("doctorId") String doctorId,
            @Param("startTime") OffsetDateTime startTime,
            @Param("endTime") OffsetDateTime endTime);

    @Query(value = """
            SELECT EXISTS (
                SELECT 1
                FROM public.doctor_availability_blocks
                WHERE removed_at IS NULL
                  AND (doctor_id = :doctorId OR doctor_id IS NULL)
                  AND start_time < :endTime
                  AND end_time > :startTime
            )
            """, nativeQuery = true)
    boolean existsActiveBlockForDoctor(
            @Param("doctorId") String doctorId,
            @Param("startTime") OffsetDateTime startTime,
            @Param("endTime") OffsetDateTime endTime);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(value = """
            UPDATE public.doctor_availability_blocks
            SET removed_by = :removedBy,
                removed_at = clock_timestamp()
            WHERE id = :id
              AND removed_at IS NULL
            """, nativeQuery = true)
    int removeBlock(
            @Param("id") UUID id,
            @Param("removedBy") String removedBy);

    @Transactional
    @Query(value = """
            SELECT public.cleanup_expired_availability_blocks(
                :retentionHours
            )
            """, nativeQuery = true)
    int deleteExpiredAvailabilityBlocks(
            @Param("retentionHours") int retentionHours);
}