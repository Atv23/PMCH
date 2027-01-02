
package com.pmch.backend.entity;

import com.pmch.backend.service.AppointmentReferenceGenerator;
import jakarta.persistence.*;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "appointment_requests")
public class Appointment {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "appointment_id", nullable = false, updatable = false)
    private UUID appointmentId;

    @Column(name = "appointment_reference", length = 8, nullable = false, updatable = false)
    private String appointmentReference;

    @PrePersist
    private void assignReference() {
        if (appointmentReference == null) {
            appointmentReference = AppointmentReferenceGenerator.generate();
        }
    }

    public String getAppointmentReference() {
        return appointmentReference;
    }

    @Column(name = "patient_id", nullable = false, length = 16, updatable = false)
    private String patientId;

    @Column(name = "first_name", nullable = false, length = 100)
    private String firstName;

    @Column(name = "last_name", nullable = false, length = 100)
    private String lastName;

    @Column(name = "appointment_time", nullable = false)
    private OffsetDateTime appointmentTime;

    @Column(name = "doctor_id", nullable = false, length = 100)
    private String doctorId;

    @Column(name = "read_status", nullable = false, insertable = false, updatable = false)
    private boolean readStatus;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private OffsetDateTime createdAt;

    @Column(name = "picked_up_at", insertable = false, updatable = false)
    private OffsetDateTime pickedUpAt;

    @Column(name = "original_appointment_time", nullable = false, insertable = false, updatable = false)
    private OffsetDateTime originalAppointmentTime;

    @Column(name = "old_appointment_time", insertable = false, updatable = false)
    private OffsetDateTime oldAppointmentTime;

    @Column(name = "appointment_cancelled_time", insertable = false, updatable = false)
    private OffsetDateTime appointmentCancelledTime;

    protected Appointment() {
    }

    public Appointment(
            String patientId,
            String firstName,
            String lastName,
            OffsetDateTime appointmentTime,
            String doctorId) {

        this.patientId = patientId;
        this.firstName = firstName;
        this.lastName = lastName;
        this.appointmentTime = appointmentTime;
        this.doctorId = doctorId;
    }

    public UUID getAppointmentId() {
        return appointmentId;
    }

    public String getPatientId() {
        return patientId;
    }

    public String getFirstName() {
        return firstName;
    }

    public String getLastName() {
        return lastName;
    }

    public OffsetDateTime getAppointmentTime() {
        return appointmentTime;
    }

    public String getDoctorId() {
        return doctorId;
    }

    public boolean isReadStatus() {
        return readStatus;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public OffsetDateTime getPickedUpAt() {
        return pickedUpAt;
    }

    public OffsetDateTime getOriginalAppointmentTime() {
        return originalAppointmentTime;
    }

    public OffsetDateTime getOldAppointmentTime() {
        return oldAppointmentTime;
    }

    public OffsetDateTime getAppointmentCancelledTime() {
        return appointmentCancelledTime;
    }

    public boolean isCancelled() {
        return appointmentCancelledTime != null;
    }
}
