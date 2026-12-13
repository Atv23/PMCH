package com.pmch.backend.config;

import com.pmch.backend.dto.DoctorResponse;

import java.util.List;

public final class DoctorCatalogue {

    private static final List<DoctorResponse> DOCTORS = List.of(
            new DoctorResponse(
                    "DOC001",
                    "Dr. Pragya Pandey",
                    "Obstetrics and Gynaecology"
            ),
            new DoctorResponse(
                    "DOC002",
                    "Dr. Madhukar Pandey",
                    "Paediatrics"
            )
    );

    private DoctorCatalogue() {
    }

    public static List<DoctorResponse> getDoctors() {
        return DOCTORS;
    }

    public static boolean isValidDoctorId(String doctorId) {

        return doctorId != null
                && DOCTORS.stream()
                        .anyMatch(doctor -> doctor.id().equals(doctorId));
    }
}