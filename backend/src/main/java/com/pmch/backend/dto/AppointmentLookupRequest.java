package com.pmch.backend.dto;

import jakarta.validation.constraints.NotNull;
import tools.jackson.databind.annotation.JsonDeserialize;

public record AppointmentLookupRequest(
        @NotNull @JsonDeserialize(using = ReferenceStringDeserializer.class) String appointmentReference
) {
    @Override
    public String toString() {
        return "AppointmentLookupRequest[REDACTED]";
    }
}
