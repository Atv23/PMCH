-- Support efficient cleanup of naturally expired availability blocks.
CREATE INDEX idx_availability_blocks_expired
    ON public.doctor_availability_blocks (end_time)
    WHERE removed_at IS NULL;

-- Support efficient cleanup of manually removed availability blocks.
CREATE INDEX idx_availability_blocks_removed
    ON public.doctor_availability_blocks (removed_at)
    WHERE removed_at IS NOT NULL;

-- Permanently delete availability blocks after their retention period.
CREATE FUNCTION public.cleanup_expired_availability_blocks(
    p_retention_hours INTEGER
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
DECLARE
    v_deleted_count INTEGER;
    v_cutoff TIMESTAMPTZ;
BEGIN
    IF p_retention_hours IS NULL OR p_retention_hours <= 0 THEN
        RAISE EXCEPTION
            'Availability retention hours must be positive.'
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
$$;

-- Only the application runtime may invoke the cleanup function.
REVOKE ALL PRIVILEGES
    ON FUNCTION public.cleanup_expired_availability_blocks(INTEGER)
    FROM PUBLIC, pmch_vendor, pmch_app;

GRANT EXECUTE
    ON FUNCTION public.cleanup_expired_availability_blocks(INTEGER)
    TO pmch_app;

COMMENT ON FUNCTION
    public.cleanup_expired_availability_blocks(INTEGER)
IS
    'Deletes naturally expired or manually removed availability blocks after the configured retention period';