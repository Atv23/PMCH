-- Track the latest vendor acknowledgement separately
-- from the immutable first pickup timestamp.
ALTER TABLE public.appointment_requests
    ADD COLUMN last_acknowledged_at TIMESTAMPTZ;

-- Initialize acknowledgement history for existing requests.
UPDATE public.appointment_requests
SET last_acknowledged_at = picked_up_at
WHERE picked_up_at IS NOT NULL;

COMMENT ON COLUMN public.appointment_requests.last_acknowledged_at IS
    'Timestamp of the most recent vendor acknowledgement';

-- Preserve the first pickup timestamp while recording
-- every subsequent unread-to-read transition.
CREATE OR REPLACE FUNCTION public.set_appointment_pickup_time()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, pg_temp
AS $function$
BEGIN
    IF TG_OP = 'INSERT' THEN
        NEW.read_status := FALSE;
        NEW.picked_up_at := NULL;
        NEW.last_acknowledged_at := NULL;
    ELSE
        NEW.picked_up_at := OLD.picked_up_at;
        NEW.last_acknowledged_at := OLD.last_acknowledged_at;

        IF OLD.read_status = FALSE
           AND NEW.read_status = TRUE THEN

            NEW.last_acknowledged_at := clock_timestamp();

            IF OLD.picked_up_at IS NULL THEN
                NEW.picked_up_at := NEW.last_acknowledged_at;
            END IF;

        END IF;
    END IF;

    RETURN NEW;
END;
$function$;

-- Require an acknowledgement timestamp for read requests.
ALTER TABLE public.appointment_requests
    ADD CONSTRAINT chk_latest_acknowledgement_timestamp
    CHECK (
        read_status = FALSE
        OR last_acknowledged_at IS NOT NULL
    );

-- Extend the existing restricted vendor view.
-- Preserve existing column names and ordering.
CREATE OR REPLACE VIEW vendor.appointment_requests AS
SELECT
    appointment_id,
    patient_id,
    first_name,
    last_name,
    appointment_time,
    doctor_id,
    read_status,
    old_appointment_time,
    appointment_cancelled_time
FROM public.appointment_requests;

REVOKE ALL PRIVILEGES
    ON TABLE vendor.appointment_requests
    FROM PUBLIC;

GRANT SELECT
    ON TABLE vendor.appointment_requests
    TO pmch_vendor;

COMMENT ON VIEW vendor.appointment_requests IS
    'Restricted vendor interface for new, rescheduled and cancelled appointment requests';

-- Replace the cleanup index to support the new retention rule.
DROP INDEX public.idx_appointment_requests_cleanup;

CREATE INDEX idx_appointment_requests_cleanup
    ON public.appointment_requests(last_acknowledged_at)
    WHERE read_status = TRUE;

-- Retain requests until both the appointment time and
-- the latest acknowledgement retention period have elapsed.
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
    IF p_retention_hours IS NULL OR p_retention_hours <= 0 THEN
        RAISE EXCEPTION 'Retention hours must be positive'
            USING ERRCODE = '22023';
    END IF;

    DELETE FROM public.appointment_requests
    WHERE read_status = TRUE
      AND appointment_time < CURRENT_TIMESTAMP
      AND last_acknowledged_at <= CURRENT_TIMESTAMP
          - (p_retention_hours * INTERVAL '1 hour');

    GET DIAGNOSTICS v_deleted_count = ROW_COUNT;

    RETURN v_deleted_count;
END;
$function$;

REVOKE ALL PRIVILEGES
    ON FUNCTION public.cleanup_expired_appointments(INTEGER)
    FROM PUBLIC;

GRANT EXECUTE
    ON FUNCTION public.cleanup_expired_appointments(INTEGER)
    TO pmch_app;

COMMENT ON FUNCTION public.cleanup_expired_appointments(INTEGER) IS
    'Deletes acknowledged requests after the appointment time and latest acknowledgement retention period have elapsed';