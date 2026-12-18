package com.pmch.backend.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;

public record AvailabilityBlockRequest(

        @Size(max = 20)
        String doctorId,

        @NotNull
        OffsetDateTime startTime,

        @NotNull
        OffsetDateTime endTime,

        @Size(max = 500)
        String reason

) {
}