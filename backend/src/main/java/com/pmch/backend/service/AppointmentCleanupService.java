
package com.pmch.backend.service;

import com.pmch.backend.repository.AppointmentRepository;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

@Service
public class AppointmentCleanupService {

    private static final Logger logger =
            LoggerFactory.getLogger(
                    AppointmentCleanupService.class
            );

    private final AppointmentRepository appointmentRepository;
    private final int retentionHours;

    public AppointmentCleanupService(
            AppointmentRepository appointmentRepository,
            @Value("${pmch.cleanup.retention-hours}")
            int retentionHours) {

        if (retentionHours <= 0) {
            throw new IllegalArgumentException(
                    "Appointment retention hours must be positive."
            );
        }

        this.appointmentRepository = appointmentRepository;
        this.retentionHours = retentionHours;
    }

    @Scheduled(fixedDelayString = "${pmch.cleanup.interval-ms}")
    public void cleanupExpiredAppointments() {

        int deletedCount =
                appointmentRepository
                        .deleteExpiredReadAppointments(retentionHours);

        if (deletedCount > 0) {
            logger.info(
                    "Appointment cleanup completed. Deleted requests: {}",
                    deletedCount
            );
        }
    }
}
