-- Provide a controlled, repeat-safe vendor acknowledgement operation.
CREATE FUNCTION vendor.acknowledge_appointment(p_appointment_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $function$
DECLARE
    v_read_status BOOLEAN;
BEGIN
    -- Lock the matching request to serialize concurrent acknowledgements.
    SELECT ar.read_status
    INTO v_read_status
    FROM public.appointment_requests AS ar
    WHERE ar.appointment_id = p_appointment_id
    FOR UPDATE;

    -- The request does not exist or has already been cleaned up.
    IF NOT FOUND THEN
        RETURN 'NOT_FOUND';
    END IF;

    -- Repeated acknowledgement must not change the first pickup timestamp.
    IF v_read_status THEN
        RETURN 'ALREADY_ACKNOWLEDGED';
    END IF;

    -- The existing trigger records the first pickup timestamp.
    UPDATE public.appointment_requests
    SET read_status = TRUE
    WHERE appointment_id = p_appointment_id;

    RETURN 'ACKNOWLEDGED';
END;
$function$;

-- Explicitly prevent public execution.
REVOKE ALL PRIVILEGES ON FUNCTION vendor.acknowledge_appointment(UUID) FROM PUBLIC;

-- Allow only the restricted vendor account to execute the operation.
GRANT EXECUTE ON FUNCTION vendor.acknowledge_appointment(UUID) TO pmch_vendor;

-- Document the acknowledgement contract.
COMMENT ON FUNCTION vendor.acknowledge_appointment(UUID) IS
    'Atomically acknowledges an appointment request by UUID while preserving the first pickup timestamp; acknowledgement does not confirm the appointment';