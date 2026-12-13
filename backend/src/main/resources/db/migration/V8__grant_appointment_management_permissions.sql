-- Allow the application to perform appointment cancellation
-- and rescheduling without granting unrestricted UPDATE access.

GRANT UPDATE (
    appointment_time,
    old_appointment_time,
    appointment_cancelled_time,
    read_status
)
ON TABLE public.appointment_requests
TO pmch_app;