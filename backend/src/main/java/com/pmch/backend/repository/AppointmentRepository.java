
package com.pmch.backend.repository;

import com.pmch.backend.entity.Appointment;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

public interface AppointmentRepository
        extends JpaRepository<Appointment, UUID> {

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Transactional
    @Query(value = """
            DELETE FROM appointment_requests
            WHERE read_status = TRUE
              AND picked_up_at <= CURRENT_TIMESTAMP
                  - (:retentionHours * INTERVAL '1 hour')
            """, nativeQuery = true)
    int deleteExpiredReadAppointments(
            @Param("retentionHours") int retentionHours
    );
}
