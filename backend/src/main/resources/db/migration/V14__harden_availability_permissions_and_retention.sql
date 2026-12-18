-- Restrict application inserts to legitimate availability fields.
REVOKE INSERT
    ON TABLE public.doctor_availability_blocks
    FROM pmch_app;

GRANT INSERT (
    id,
    doctor_id,
    start_time,
    end_time,
    reason,
    created_by
)
    ON TABLE public.doctor_availability_blocks
    TO pmch_app;

-- Enforce irreversible removal with database-controlled timestamps.
CREATE FUNCTION public.enforce_availability_removal()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, pg_temp
AS $function$
BEGIN
    IF OLD.removed_at IS NOT NULL THEN
        RAISE EXCEPTION 'Removed availability blocks cannot be modified'
            USING ERRCODE = '23514';
    END IF;

    IF NEW.removed_by IS DISTINCT FROM 'doctor' THEN
        RAISE EXCEPTION 'Invalid availability removal account'
            USING ERRCODE = '23514';
    END IF;

    NEW.removed_at := clock_timestamp();

    RETURN NEW;
END;
$function$;

CREATE TRIGGER trg_enforce_availability_removal
BEFORE UPDATE OF removed_by, removed_at
ON public.doctor_availability_blocks
FOR EACH ROW
EXECUTE FUNCTION public.enforce_availability_removal();

REVOKE ALL PRIVILEGES
    ON FUNCTION public.enforce_availability_removal()
    FROM PUBLIC, pmch_vendor, pmch_app;

-- Enforce the minimum approved appointment retention period.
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
    IF p_retention_hours IS NULL OR p_retention_hours < 12 THEN
        RAISE EXCEPTION 'Appointment retention must be at least 12 hours'
            USING ERRCODE = '22023';
    END IF;

    DELETE FROM public.appointment_requests
    WHERE read_status = TRUE
      AND appointment_time < CURRENT_TIMESTAMP
      AND last_acknowledged_at <= CURRENT_TIMESTAMP
          - make_interval(hours => p_retention_hours);

    GET DIAGNOSTICS v_deleted_count = ROW_COUNT;

    RETURN v_deleted_count;
END;
$function$;

-- Enforce the minimum approved availability retention period.
CREATE OR REPLACE FUNCTION public.cleanup_expired_availability_blocks(
    p_retention_hours INTEGER
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $function$
DECLARE
    v_deleted_count INTEGER;
    v_cutoff TIMESTAMPTZ;
BEGIN
    IF p_retention_hours IS NULL OR p_retention_hours < 12 THEN
        RAISE EXCEPTION 'Availability retention must be at least 12 hours'
            USING ERRCODE = '22023';
    END IF;

    v_cutoff := clock_timestamp()
        - make_interval(hours => p_retention_hours);

    DELETE FROM public.doctor_availability_blocks
    WHERE (
        removed_at IS NULL
        AND end_time <= v_cutoff
    )
    OR (
        removed_at IS NOT NULL
        AND removed_at <= v_cutoff
    );

    GET DIAGNOSTICS v_deleted_count = ROW_COUNT;

    RETURN v_deleted_count;
END;
$function$;

-- Preserve restricted cleanup permissions.
REVOKE ALL PRIVILEGES
    ON FUNCTION public.cleanup_expired_appointments(INTEGER)
    FROM PUBLIC, pmch_vendor, pmch_app;

REVOKE ALL PRIVILEGES
    ON FUNCTION public.cleanup_expired_availability_blocks(INTEGER)
    FROM PUBLIC, pmch_vendor, pmch_app;

GRANT EXECUTE
    ON FUNCTION public.cleanup_expired_appointments(INTEGER)
    TO pmch_app;

GRANT EXECUTE
    ON FUNCTION public.cleanup_expired_availability_blocks(INTEGER)
    TO pmch_app;