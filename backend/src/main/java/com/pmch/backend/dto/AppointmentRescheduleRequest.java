package com.pmch.backend.dto;

import jakarta.validation.constraints.NotNull;
import tools.jackson.databind.annotation.JsonDeserialize;
import java.time.OffsetDateTime;

public record AppointmentRescheduleRequest(
        @NotNull @JsonDeserialize(using = ReferenceStringDeserializer.class) String appointmentReference,
        @NotNull OffsetDateTime appointmentTime
) {
    @Override
    public String toString() {
        return "AppointmentRescheduleRequest[REDACTED]";
    }
}
