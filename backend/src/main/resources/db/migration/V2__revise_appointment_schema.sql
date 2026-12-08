
-- Prevent accidental deletion of existing records.
LOCK TABLE appointments, patients IN ACCESS EXCLUSIVE MODE;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM appointments)
       OR EXISTS (SELECT 1 FROM patients) THEN
        RAISE EXCEPTION
            'V2 migration aborted: existing patient or appointment records found.';
    END IF;
END;
$$;

-- Remove the superseded patient registry schema.
-- Drop appointments first because it references patients.
DROP TABLE appointments;
DROP TABLE patients;

-- Create the temporary appointment request table.
CREATE TABLE appointment_requests (

    appointment_id UUID PRIMARY KEY
        DEFAULT gen_random_uuid(),

    patient_id VARCHAR(16) NOT NULL,

    first_name VARCHAR(100) NOT NULL,

    last_name VARCHAR(100) NOT NULL,

    appointment_time TIMESTAMPTZ NOT NULL,

    doctor_id VARCHAR(100) NOT NULL,

    read_status BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    picked_up_at TIMESTAMPTZ,

    CONSTRAINT chk_read_timestamp
        CHECK (
            read_status = FALSE
            OR picked_up_at IS NOT NULL
        )
);

-- Index unread requests for vendor retrieval.
CREATE INDEX idx_appointment_requests_unread
    ON appointment_requests(created_at)
    WHERE read_status = FALSE;

-- Index read requests for scheduled cleanup.
CREATE INDEX idx_appointment_requests_cleanup
    ON appointment_requests(picked_up_at)
    WHERE read_status = TRUE;

-- Automatically record the first vendor read timestamp.
CREATE FUNCTION set_appointment_pickup_time()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        NEW.read_status := FALSE;
        NEW.picked_up_at := NULL;
    ELSE
        IF OLD.read_status = FALSE
           AND NEW.read_status = TRUE
           AND OLD.picked_up_at IS NULL THEN

            NEW.picked_up_at := clock_timestamp();

        ELSE
            NEW.picked_up_at := OLD.picked_up_at;
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_appointment_pickup_time
BEFORE INSERT OR UPDATE ON appointment_requests
FOR EACH ROW
EXECUTE FUNCTION set_appointment_pickup_time();

