package com.pmch.backend.service;

import com.pmch.backend.config.DoctorCatalogue;
import com.pmch.backend.entity.DoctorAvailabilityBlock;
import com.pmch.backend.repository.DoctorAvailabilityBlockRepository;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class DoctorAvailabilityService {

    private final DoctorAvailabilityBlockRepository repository;
    private final SchedulingWriteLock schedulingWriteLock;

    @PersistenceContext
    private EntityManager entityManager;

    public DoctorAvailabilityService(
            DoctorAvailabilityBlockRepository repository,
            SchedulingWriteLock schedulingWriteLock) {

        this.repository = repository;
        this.schedulingWriteLock = schedulingWriteLock;
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public DoctorAvailabilityBlock createBlock(
            String doctorId,
            OffsetDateTime startTime,
            OffsetDateTime endTime,
            String reason,
            String username) {

        requireDoctorAccount(username);

        validateTimeRange(startTime, endTime);

        if (doctorId != null
                && !DoctorCatalogue.isValidDoctorId(doctorId)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid doctor identifier.");
        }

        String normalizedReason = normalizeReason(reason);

        schedulingWriteLock.acquire();

        DoctorAvailabilityBlock block =
                new DoctorAvailabilityBlock(
                        doctorId,
                        startTime,
                        endTime,
                        normalizedReason,
                        username);

        DoctorAvailabilityBlock savedBlock =
                repository.save(block);

        // Retrieve database-generated audit information.
        entityManager.flush();
        entityManager.refresh(savedBlock);

        return savedBlock;
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public void removeBlock(
            UUID blockId,
            String username) {

        requireDoctorAccount(username);

        schedulingWriteLock.acquire();

        DoctorAvailabilityBlock block =
                repository.findById(blockId)
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Availability block not found."));

        // Preserve the original removal audit information.
        if (!block.isActive()) {
            return;
        }

        int updatedCount = repository.removeBlock(
                blockId,
                username);

        if (updatedCount != 1) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Availability block could not be removed.");
        }
    }

    @Transactional(readOnly = true)
    public List<DoctorAvailabilityBlock> getActiveBlocks(
            OffsetDateTime startTime,
            OffsetDateTime endTime) {

        validateTimeRange(startTime, endTime);

        return repository.findActiveBlocks(
                startTime,
                endTime);
    }

    private void validateTimeRange(
            OffsetDateTime startTime,
            OffsetDateTime endTime) {

        if (startTime == null
                || endTime == null
                || !endTime.isAfter(startTime)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "End time must be after start time.");
        }
    }

    private String normalizeReason(String reason) {

        if (reason == null || reason.isBlank()) {
            return null;
        }

        String normalized = reason.strip();

        if (normalized.length() > 500) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Reason must not exceed 500 characters.");
        }

        return normalized;
    }

    private void requireDoctorAccount(String username) {

        if (!"doctor".equals(username)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only the doctor account may modify availability.");
        }
    }
}