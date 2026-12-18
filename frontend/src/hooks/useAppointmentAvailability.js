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
        const availability = await fetchAppointmentAvailability(
          doctorId,
          date,
          controller.signal,
        );

        if (!controller.signal.aborted) {
          setResult({
            key: requestKey,
            bookedSlots: availability.bookedSlots,
            unavailableSlots: availability.unavailableSlots,
            error: "",
          });
        }
      } catch {
        if (!controller.signal.aborted) {
          setResult({
            key: requestKey,
            bookedSlots: [],
            unavailableSlots: [],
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
    unavailableSlots: currentResult?.unavailableSlots ?? [],
    loading: Boolean(enabled && !currentResult),
    error: currentResult?.error ?? "",
    ready: Boolean(currentResult && !currentResult.error),
    refresh,
  };
}