-- Store doctor-specific unavailability and hospital-wide closures.
-- A NULL doctor_id represents a hospital-wide closure.
CREATE TABLE public.doctor_availability_blocks (
    id UUID PRIMARY KEY,

    doctor_id VARCHAR(20),

    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,

    reason VARCHAR(500),

    created_by VARCHAR(50) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    removed_by VARCHAR(50),
    removed_at TIMESTAMPTZ,

    CONSTRAINT chk_availability_block_time_range
        CHECK (end_time > start_time),

    CONSTRAINT chk_availability_block_doctor_id
        CHECK (
            doctor_id IS NULL
            OR LENGTH(TRIM(doctor_id)) > 0
        ),

    CONSTRAINT chk_availability_block_creator
        CHECK (created_by = 'doctor'),

    CONSTRAINT chk_availability_block_removal
        CHECK (
            (removed_by IS NULL AND removed_at IS NULL)
            OR (
                removed_by IS NOT NULL
                AND removed_at IS NOT NULL
                AND removed_by = 'doctor'
                AND removed_at >= created_at
            )
        )
);

-- Support active availability lookups by doctor and time range.
CREATE INDEX idx_availability_blocks_active
    ON public.doctor_availability_blocks (
        doctor_id,
        start_time,
        end_time
    )
    WHERE removed_at IS NULL;

-- Prevent public and vendor access to staff availability records.
REVOKE ALL PRIVILEGES
    ON TABLE public.doctor_availability_blocks
    FROM PUBLIC, pmch_vendor, pmch_app;

-- Allow the application to read and create availability blocks.
GRANT SELECT, INSERT
    ON TABLE public.doctor_availability_blocks
    TO pmch_app;

-- Allow logical removal without modifying the original block.
GRANT UPDATE (removed_by, removed_at)
    ON TABLE public.doctor_availability_blocks
    TO pmch_app;

COMMENT ON TABLE public.doctor_availability_blocks IS
    'Doctor unavailability and hospital-wide closures with removal audit information';

COMMENT ON COLUMN public.doctor_availability_blocks.doctor_id IS
    'Doctor identifier from the backend catalogue; NULL represents a hospital-wide closure';

COMMENT ON COLUMN public.doctor_availability_blocks.start_time IS
    'Inclusive start of the unavailable time interval';

COMMENT ON COLUMN public.doctor_availability_blocks.end_time IS
    'Exclusive end of the unavailable time interval';

COMMENT ON COLUMN public.doctor_availability_blocks.reason IS
    'Optional staff-only reason for unavailability';

COMMENT ON COLUMN public.doctor_availability_blocks.removed_at IS
    'Logical removal timestamp; NULL indicates an active block';