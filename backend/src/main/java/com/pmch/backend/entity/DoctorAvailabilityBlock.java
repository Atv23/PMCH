package com.pmch.backend.entity;

import jakarta.persistence.*;

import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "doctor_availability_blocks", schema = "public")
public class DoctorAvailabilityBlock {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", nullable = false, updatable = false)
    private UUID id;

    @Column(name = "doctor_id", length = 20, updatable = false)
    private String doctorId;

    @Column(name = "start_time", nullable = false, updatable = false)
    private OffsetDateTime startTime;

    @Column(name = "end_time", nullable = false, updatable = false)
    private OffsetDateTime endTime;

    @Column(name = "reason", length = 500, updatable = false)
    private String reason;

    @Column(name = "created_by", nullable = false, length = 50, updatable = false)
    private String createdBy;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private OffsetDateTime createdAt;

    @Column(name = "removed_by", length = 50, insertable = false, updatable = false)
    private String removedBy;

    @Column(name = "removed_at", insertable = false, updatable = false)
    private OffsetDateTime removedAt;

    protected DoctorAvailabilityBlock() {
    }

    public DoctorAvailabilityBlock(
            String doctorId,
            OffsetDateTime startTime,
            OffsetDateTime endTime,
            String reason,
            String createdBy) {

        this.doctorId = doctorId;
        this.startTime = startTime;
        this.endTime = endTime;
        this.reason = reason;
        this.createdBy = createdBy;
    }

    public UUID getId() {
        return id;
    }

    public String getDoctorId() {
        return doctorId;
    }

    public OffsetDateTime getStartTime() {
        return startTime;
    }

    public OffsetDateTime getEndTime() {
        return endTime;
    }

    public String getReason() {
        return reason;
    }

    public String getCreatedBy() {
        return createdBy;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public String getRemovedBy() {
        return removedBy;
    }

    public OffsetDateTime getRemovedAt() {
        return removedAt;
    }

    public boolean isActive() {
        return removedAt == null;
    }

    public boolean isHospitalWide() {
        return doctorId == null;
    }
}