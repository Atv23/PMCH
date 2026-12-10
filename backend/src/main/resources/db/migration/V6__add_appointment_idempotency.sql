-- Store a unique submission key for appointment retry protection.
ALTER TABLE public.appointment_requests
    ADD COLUMN idempotency_key UUID;

-- Prevent concurrent submissions from creating duplicate requests.
ALTER TABLE public.appointment_requests
    ADD CONSTRAINT uq_appointment_idempotency_key
    UNIQUE (idempotency_key);

-- Allow the application to supply the submission key.
GRANT INSERT (idempotency_key)
    ON TABLE public.appointment_requests TO pmch_app;

COMMENT ON COLUMN public.appointment_requests.idempotency_key IS
    'Client-generated submission key retained only for the lifetime of the appointment request';