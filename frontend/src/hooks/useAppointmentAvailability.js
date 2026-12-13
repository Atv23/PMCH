import { useEffect, useState } from "react";

import {
  fetchAppointmentAvailability,
} from "../api/appointmentAvailabilityApi";

export default function useAppointmentAvailability(
  doctorId,
  date,
  enabled,
) {
  const [refreshCount, setRefreshCount] = useState(0);
  const [result, setResult] = useState(null);

  const requestKey = JSON.stringify([
    doctorId,
    date,
    refreshCount,
  ]);

  useEffect(() => {
    if (!enabled || !doctorId || !date) {
      return;
    }

    const controller = new AbortController();

    async function loadAvailability() {
      try {
        const bookedSlots = await fetchAppointmentAvailability(
          doctorId,
          date,
          controller.signal,
        );

        if (!controller.signal.aborted) {
          setResult({
            key: requestKey,
            bookedSlots,
            error: "",
          });
        }
      } catch {
        if (!controller.signal.aborted) {
          setResult({
            key: requestKey,
            bookedSlots: [],
            error:
              "Unable to retrieve appointment availability. Please try again.",
          });
        }
      }
    }

    loadAvailability();

    return () => controller.abort();
  }, [doctorId, date, enabled, requestKey]);

  const currentResult =
    enabled && result?.key === requestKey ? result : null;

  function refresh() {
    setRefreshCount((previous) => previous + 1);
  }

  return {
    bookedSlots: currentResult?.bookedSlots ?? [],
    loading: Boolean(enabled && !currentResult),
    error: currentResult?.error ?? "",
    ready: Boolean(currentResult && !currentResult.error),
    refresh,
  };
}