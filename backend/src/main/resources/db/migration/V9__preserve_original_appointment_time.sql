-- Preserve the original appointment time for submission idempotency.
ALTER TABLE public.appointment_requests
    ADD COLUMN original_appointment_time TIMESTAMPTZ;

UPDATE public.appointment_requests
SET original_appointment_time = appointment_time;

ALTER TABLE public.appointment_requests
    ALTER COLUMN original_appointment_time SET NOT NULL;

CREATE FUNCTION public.set_original_appointment_time()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, pg_temp
AS $function$
BEGIN
    NEW.original_appointment_time := NEW.appointment_time;

    RETURN NEW;
END;
$function$;

CREATE TRIGGER trg_original_appointment_time
BEFORE INSERT ON public.appointment_requests
FOR EACH ROW
EXECUTE FUNCTION public.set_original_appointment_time();

COMMENT ON COLUMN public.appointment_requests.original_appointment_time IS
    'Immutable original appointment time used for submission idempotency';