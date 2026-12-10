-- Restrict the application account to approved persistence operations.
REVOKE ALL PRIVILEGES ON TABLE public.appointment_requests FROM pmch_app;

-- Allow insertion of application-supplied appointment fields only.
GRANT INSERT (
    appointment_id,
    patient_id,
    first_name,
    last_name,
    appointment_time,
    doctor_id
) ON TABLE public.appointment_requests TO pmch_app;

-- Allow appointment retrieval through the persistence layer.
GRANT SELECT ON TABLE public.appointment_requests TO pmch_app;

-- Provide controlled cleanup without granting direct DELETE permission.
CREATE FUNCTION public.cleanup_expired_appointments(p_retention_hours INTEGER)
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

    -- Delete only acknowledged requests beyond the retention threshold.
    DELETE FROM public.appointment_requests
    WHERE read_status = TRUE
      AND picked_up_at <= CURRENT_TIMESTAMP
          - (p_retention_hours * INTERVAL '1 hour');

    GET DIAGNOSTICS v_deleted_count = ROW_COUNT;

    RETURN v_deleted_count;
END;
$function$;

-- Prevent public execution of the privileged cleanup operation.
REVOKE ALL PRIVILEGES ON FUNCTION public.cleanup_expired_appointments(INTEGER) FROM PUBLIC;

-- Allow the application scheduler to invoke controlled cleanup.
GRANT EXECUTE ON FUNCTION public.cleanup_expired_appointments(INTEGER) TO pmch_app;

-- Document the cleanup contract.
COMMENT ON FUNCTION public.cleanup_expired_appointments(INTEGER) IS
    'Deletes only acknowledged appointment requests beyond the supplied positive retention period and returns the number of deleted records';