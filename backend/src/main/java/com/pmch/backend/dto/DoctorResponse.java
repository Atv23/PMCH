package com.pmch.backend.dto;

public record DoctorResponse(
        String id,
        String name,
        String specialization
) {
}