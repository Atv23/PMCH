import { normalizeReference } from "../utils/appointmentReference";
const MANAGEMENT_ENDPOINT = "/api/appointments";
const REQUEST_TIMEOUT_MS = 15000;

export class AppointmentManagementApiError extends Error {
  constructor(message, status = null, code = null) {
    super(message);
    this.name = "AppointmentManagementApiError";
    this.status = status;
    this.code = code;
  }
}

function isValidResponse(data, appointmentReference) {
  return (
    data &&
    typeof data === "object" &&
    data.appointmentReference === appointmentReference &&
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

async function managementRequest(action, input) {
  const appointmentReference = normalizeReference(input.appointmentReference);
  if (!appointmentReference) throw new AppointmentManagementApiError("Invalid appointment reference.", 400);
  const payload = { ...input, appointmentReference };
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

    if (!isValidResponse(data, payload.appointmentReference)) {
      throw new AppointmentManagementApiError(
        "Invalid appointment details received.",
      );
    }

    // Keep unexpected server fields out of React state.
    const { patientName, doctorId, doctorName, specialization, appointmentTime,
      modificationDeadline, status, canModify } = data;
    return { appointmentReference, patientName, doctorId, doctorName, specialization,
      appointmentTime, modificationDeadline, status, canModify };
  } finally {
    clearTimeout(timeout);
  }
}

export function lookupAppointment(appointmentReference) {
  return managementRequest("lookup", { appointmentReference });
}

export function cancelAppointment(appointmentReference) {
  return managementRequest("cancel", { appointmentReference });
}

export function rescheduleAppointment(appointmentReference, appointmentTime) {
  return managementRequest("reschedule", {
    appointmentReference,
    appointmentTime,
  });
}