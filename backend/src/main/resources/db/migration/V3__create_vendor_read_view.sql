-- Create a dedicated schema for restricted vendor integration.
CREATE SCHEMA vendor AUTHORIZATION pmch_migrator;

-- Remove default public access to the vendor schema.
REVOKE ALL PRIVILEGES ON SCHEMA vendor FROM PUBLIC;

-- Allow the vendor to access explicitly granted schema objects.
GRANT USAGE ON SCHEMA vendor TO pmch_vendor;

-- Expose only the approved appointment request fields.
CREATE VIEW vendor.appointment_requests AS
SELECT
    appointment_id,
    patient_id,
    first_name,
    last_name,
    appointment_time,
    doctor_id,
    read_status
FROM public.appointment_requests;

-- Remove any public access to the view.
REVOKE ALL PRIVILEGES ON TABLE vendor.appointment_requests FROM PUBLIC;

-- Grant read-only access to the vendor.
GRANT SELECT ON TABLE vendor.appointment_requests TO pmch_vendor;

-- Document the vendor-facing database contract.
COMMENT ON SCHEMA vendor IS
    'Restricted database interface for appointment vendor integration';

COMMENT ON VIEW vendor.appointment_requests IS
    'Approved appointment request fields for vendor retrieval; read status indicates pickup, not appointment confirmation';
