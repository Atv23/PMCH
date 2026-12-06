
-- Stores each unique patient.
CREATE TABLE patients (
	    patient_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	    first_name VARCHAR(100) NOT NULL,
	    last_name VARCHAR(100) NOT NULL,
	    phone VARCHAR(20),
	    email VARCHAR(255),
	    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
	    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Stores every appointment. A patient can have multiple appointments.
CREATE TABLE appointments (
	    appointment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	    patient_id UUID NOT NULL REFERENCES patients(patient_id),
	    doctor_id VARCHAR(100) NOT NULL,
	    appointment_time TIMESTAMPTZ NOT NULL,

	    -- Indicates whether the vendor has picked up this appointment.
    vendor_picked_up BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Helps retrieve appointments belonging to a patient.
CREATE INDEX idx_appointments_patient_id
    ON appointments(patient_id);

-- Helps the vendor find appointments that have not been picked up.
CREATE INDEX idx_appointments_vendor_picked_up
    ON appointments(vendor_picked_up);

