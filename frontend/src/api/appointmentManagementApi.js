const MANAGEMENT_ENDPOINT = "/api/appointments";
const REQUEST_TIMEOUT_MS = 15000;

export function isValidAppointmentId(value) {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      value,
    )
  );
}

export class AppointmentManagementApiError extends Error {
  constructor(message, status = null, code = null) {
    super(message);
    this.name = "AppointmentManagementApiError";
    this.status = status;
    this.code = code;
  }
}

function isValidResponse(data, appointmentId) {
  return (
    data &&
    typeof data === "object" &&
    isValidAppointmentId(data.appointmentId) &&
    data.appointmentId.toLowerCase() === appointmentId.toLowerCase() &&
    ["patientName", "doctorId", "doctorName", "specialization"].every(
      (field) =>
        typeof data[field] === "string" && data[field].trim().length > 0,
    ) &&
    typeof data.appointmentTime === "string" &&
    Number.isFinite(Date.parse(data.appointmentTime)) &&
    typeof data.modificationDeadline === "string" &&
    Number.isFinite(Date.parse(data.modificationDeadline)) &&
    ["Requested", "Cancelled"].includes(data.status) &&
    typeof data.canModify === "boolean" &&
    !(data.status === "Cancelled" && data.canModify)
  );
}

async function managementRequest(action, payload) {
  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    REQUEST_TIMEOUT_MS,
  );

  try {
    const response = await fetch(`${MANAGEMENT_ENDPOINT}/${action}`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      cache: "no-store",
      signal: controller.signal,
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      let data = null;

      try {
        data = await response.json();
      } catch {
        // The server may return a response without a JSON body.
      }

      throw new AppointmentManagementApiError(
        typeof data?.message === "string"
          ? data.message
          : "Unable to process your appointment request.",
        response.status,
        typeof data?.code === "string" ? data.code : null,
      );
    }

    const data = await response.json();

    if (!isValidResponse(data, payload.appointmentId)) {
      throw new AppointmentManagementApiError(
        "Invalid appointment details received.",
      );
    }

    return data;
  } finally {
    clearTimeout(timeout);
  }
}

export function lookupAppointment(appointmentId) {
  return managementRequest("lookup", { appointmentId });
}

export function cancelAppointment(appointmentId) {
  return managementRequest("cancel", { appointmentId });
}

export function rescheduleAppointment(appointmentId, appointmentTime) {
  return managementRequest("reschedule", {
    appointmentId,
    appointmentTime,
  });
}