package com.pmch.backend.service;

import com.pmch.backend.repository.AppointmentRepository;
import com.pmch.backend.repository.DoctorAvailabilityBlockRepository;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

@Service
public class AppointmentCleanupService {

        private static final Logger logger = LoggerFactory.getLogger(
                        AppointmentCleanupService.class);

        private final AppointmentRepository appointmentRepository;

        private final DoctorAvailabilityBlockRepository availabilityBlockRepository;

        private final int retentionHours;

        private final int availabilityRetentionHours;

        public AppointmentCleanupService(
                        AppointmentRepository appointmentRepository,
                        DoctorAvailabilityBlockRepository availabilityBlockRepository,
                        @Value("${pmch.cleanup.retention-hours}") int retentionHours,
                        @Value("${pmch.cleanup.availability-retention-hours}") int availabilityRetentionHours) {

                if (retentionHours < 12) {
                        throw new IllegalArgumentException(
                                        "Appointment retention hours must be at least 12.");
                }

                if (availabilityRetentionHours < 12) {
                        throw new IllegalArgumentException(
                                        "Availability retention hours must be at least 12.");
                }

                this.appointmentRepository = appointmentRepository;
                this.availabilityBlockRepository = availabilityBlockRepository;
                this.retentionHours = retentionHours;
                this.availabilityRetentionHours = availabilityRetentionHours;
        }

        @Scheduled(fixedDelayString = "${pmch.cleanup.interval-ms}")
        public void cleanupExpiredAppointments() {

                int deletedCount = appointmentRepository
                                .deleteExpiredReadAppointments(retentionHours);

                if (deletedCount > 0) {
                        logger.info(
                                        "Appointment cleanup completed. Deleted requests: {}",
                                        deletedCount);
                }
        }

        @Scheduled(fixedDelayString = "${pmch.cleanup.interval-ms}")
        public void cleanupExpiredAvailabilityBlocks() {

                int deletedCount = availabilityBlockRepository
                                .deleteExpiredAvailabilityBlocks(
                                                availabilityRetentionHours);

                if (deletedCount > 0) {
                        logger.info(
                                        "Availability cleanup completed. Deleted blocks: {}",
                                        deletedCount);
                }
        }
}
