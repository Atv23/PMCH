-- Support rescheduling and cancellation within the existing request row.
ALTER TABLE public.appointment_requests
    ADD COLUMN old_appointment_time TIMESTAMPTZ,
    ADD COLUMN appointment_cancelled_time TIMESTAMPTZ;

COMMENT ON COLUMN public.appointment_requests.old_appointment_time IS
    'Previous appointment time before the most recent rescheduling operation';

COMMENT ON COLUMN public.appointment_requests.appointment_cancelled_time IS
    'Timestamp at which the appointment request was cancelled; NULL for active requests';

-- Prevent multiple active appointments for the same doctor and time slot.
-- Cancelled appointments remain stored but no longer occupy a slot.
CREATE UNIQUE INDEX uq_appointment_doctor_slot
    ON public.appointment_requests (
        doctor_id,
        appointment_time
    )
    WHERE appointment_cancelled_time IS NULL;

COMMENT ON INDEX public.uq_appointment_doctor_slot IS
    'Prevents multiple active appointment requests for the same doctor and appointment instant';

-- Protect future appointments from premature cleanup.
CREATE OR REPLACE FUNCTION public.cleanup_expired_appointments(
    p_retention_hours INTEGER
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $function$
DECLARE
    v_deleted_count INTEGER;
BEGIN
    -- Reject invalid retention periods.
    IF p_retention_hours IS NULL OR p_retention_hours <= 0 THEN
        RAISE EXCEPTION 'Retention hours must be positive'
            USING ERRCODE = '22023';
    END IF;

    -- Delete only acknowledged requests after both the appointment
    -- time and the configured pickup retention period have elapsed.
    DELETE FROM public.appointment_requests
    WHERE read_status = TRUE
      AND appointment_time < CURRENT_TIMESTAMP
      AND picked_up_at <= CURRENT_TIMESTAMP
          - (p_retention_hours * INTERVAL '1 hour');

    GET DIAGNOSTICS v_deleted_count = ROW_COUNT;

    RETURN v_deleted_count;
END;
$function$;

-- Preserve restricted access to the cleanup operation.
REVOKE ALL PRIVILEGES
    ON FUNCTION public.cleanup_expired_appointments(INTEGER)
    FROM PUBLIC;

GRANT EXECUTE
    ON FUNCTION public.cleanup_expired_appointments(INTEGER)
    TO pmch_app;

COMMENT ON FUNCTION public.cleanup_expired_appointments(INTEGER) IS
    'Deletes acknowledged appointment requests only after both the appointment time and the configured pickup retention period have elapsed';