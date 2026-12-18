package com.pmch.backend.dto;

import com.pmch.backend.entity.DoctorAvailabilityBlock;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.UUID;

public record AvailabilityBlockResponse(

        UUID id,
        String doctorId,
        boolean hospitalWide,
        OffsetDateTime startTime,
        OffsetDateTime endTime,
        String reason,
        String createdBy,
        OffsetDateTime createdAt

) {

    public static AvailabilityBlockResponse from(
            DoctorAvailabilityBlock block,
            ZoneId timezone) {

        return new AvailabilityBlockResponse(
                block.getId(),
                block.getDoctorId(),
                block.isHospitalWide(),
                block.getStartTime()
                        .atZoneSameInstant(timezone)
                        .toOffsetDateTime(),
                block.getEndTime()
                        .atZoneSameInstant(timezone)
                        .toOffsetDateTime(),
                block.getReason(),
                block.getCreatedBy(),
                block.getCreatedAt()
                        .atZoneSameInstant(timezone)
                        .toOffsetDateTime()
        );
    }
}