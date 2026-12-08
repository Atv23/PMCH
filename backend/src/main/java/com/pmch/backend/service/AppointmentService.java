package com.pmch.backend.service;

import com.pmch.backend.dto.AppointmentRequest;
import com.pmch.backend.entity.Appointment;
import com.pmch.backend.exception.InvalidAppointmentRequestException;
import com.pmch.backend.repository.AppointmentRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AppointmentService {

    private final AppointmentRepository appointmentRepository;
    private final PatientIdGenerator patientIdGenerator;

    public AppointmentService(
            AppointmentRepository appointmentRepository,
            PatientIdGenerator patientIdGenerator) {

        this.appointmentRepository = appointmentRepository;
        this.patientIdGenerator = patientIdGenerator;
    }

    @Transactional
    public Appointment submitAppointment(
            AppointmentRequest request) {

        String patientId;

        try {
            patientId = patientIdGenerator.generate(
                    request.firstName(),
                    request.lastName(),
                    request.mobileNumber()
            );
        } catch (IllegalArgumentException exception) {
            throw new InvalidAppointmentRequestException();
        }

        Appointment appointment = new Appointment(
                patientId,
                request.firstName(),
                request.lastName(),
                request.appointmentTime(),
                request.doctorId()
        );

        return appointmentRepository.save(appointment);
    }
}