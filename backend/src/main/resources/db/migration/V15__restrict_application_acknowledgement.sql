-- The application must be able to reset read_status after a patient modification,
-- but only the vendor's controlled SECURITY DEFINER function may acknowledge.
-- This invoker-rights trigger sees pmch_app for direct application writes and
-- the migration owner for writes inside vendor.acknowledge_appointment().
CREATE FUNCTION public.prevent_application_acknowledgement()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, pg_temp
AS $function$
BEGIN
    IF current_user = 'pmch_app' AND NEW.read_status = TRUE
       AND OLD.read_status = FALSE THEN
        RAISE EXCEPTION 'Application cannot acknowledge appointment requests'
            USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.prevent_application_acknowledgement() FROM PUBLIC;

CREATE TRIGGER trg_prevent_application_acknowledgement
BEFORE UPDATE OF read_status ON public.appointment_requests
FOR EACH ROW EXECUTE FUNCTION public.prevent_application_acknowledgement();
