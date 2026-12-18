const AVAILABILITY_ENDPOINT = "/api/appointments/availability";
const REQUEST_TIMEOUT_MS = 15000;

const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

export async function fetchAppointmentAvailability(doctorId, date, signal) {
  const controller = new AbortController();

  function abortRequest() {
    controller.abort();
  }

  if (signal?.aborted) {
    controller.abort();
  }

  signal?.addEventListener("abort", abortRequest, { once: true });

  const timeout = setTimeout(abortRequest, REQUEST_TIMEOUT_MS);

  try {
    const params = new URLSearchParams({
      doctorId,
      date,
    });

    const response = await fetch(`${AVAILABILITY_ENDPOINT}?${params}`, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error("Unable to retrieve appointment availability.");
    }

    const result = await response.json();

    if (
      result?.doctorId !== doctorId ||
      result?.date !== date ||
      !Array.isArray(result?.bookedSlots) ||
      !Array.isArray(result?.unavailableSlots) ||
      !result.bookedSlots.every(
        (slot) => typeof slot === "string" && TIME_PATTERN.test(slot),
      ) ||
      !result.unavailableSlots.every(
        (slot) => typeof slot === "string" && TIME_PATTERN.test(slot),
      )
    ) {
      throw new Error("Invalid appointment availability response.");
    }

    return {
      bookedSlots: result.bookedSlots,
      unavailableSlots: result.unavailableSlots,
    };
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", abortRequest);
  }
}
