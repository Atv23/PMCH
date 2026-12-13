const APPOINTMENT_ENDPOINT = "/api/appointments";
const REQUEST_TIMEOUT_MS = 15000;

export class AppointmentApiError extends Error {
  constructor(message, status = null, code = null) {
    super(message);

    this.name = "AppointmentApiError";
    this.status = status;
    this.code = code;
  }
}

export async function submitAppointment(payload, idempotencyKey) {
  const controller = new AbortController();

  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    let response;

    try {
      response = await fetch(APPOINTMENT_ENDPOINT, {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "Idempotency-Key": idempotencyKey,
        },

        body: JSON.stringify(payload),
        signal: controller.signal,
      });
    } catch {
      throw new AppointmentApiError(
        "Unable to verify whether your appointment request was received.",
      );
    }

    if (response.status === 400) {
      throw new AppointmentApiError(
        "The appointment request contains invalid details or the selected time is no longer valid.",
        400,
      );
    }

    if (response.status === 409) {
      let code = null;

      try {
        const result = await response.json();

        if (typeof result?.code === "string") {
          code = result.code;
        }
      } catch {
        // Preserve generic conflict handling for invalid responses.
      }

      throw new AppointmentApiError(
        "The appointment request conflicts with an existing request.",
        409,
        code,
      );
    }

    if (response.status !== 201) {
      throw new AppointmentApiError(
        "Unable to verify whether your appointment request was received.",
        response.status,
      );
    }

    let result;

    try {
      result = await response.json();
    } catch {
      throw new AppointmentApiError(
        "Unable to verify the appointment submission response.",
        201,
      );
    }

    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (
      typeof result?.appointmentId !== "string" ||
      !uuidPattern.test(result.appointmentId)
    ) {
      throw new AppointmentApiError(
        "Unable to verify the appointment submission response.",
        201,
      );
    }

    return {
      appointmentId: result.appointmentId,
    };
  } finally {
    clearTimeout(timeout);
  }
}
