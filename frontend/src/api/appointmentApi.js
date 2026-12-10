
const APPOINTMENT_ENDPOINT = '/api/appointments';

export class AppointmentApiError extends Error {
  constructor(message, status = null) {
    super(message);

    this.name = 'AppointmentApiError';
    this.status = status;
  }
}

export async function submitAppointment(payload, idempotencyKey) {
  let response;

  try {
    response = await fetch(APPOINTMENT_ENDPOINT, {
      method: 'POST',

      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'Idempotency-Key': idempotencyKey,
      },

      body: JSON.stringify(payload),
    });
  } catch {
    throw new AppointmentApiError(
      'Unable to verify whether your appointment request was received.'
    );
  }

  if (response.status === 400) {
    throw new AppointmentApiError(
      'The appointment request contains invalid details or the selected time is no longer valid.',
      400
    );
  }

  if (response.status !== 201) {
    throw new AppointmentApiError(
      'Unable to verify whether your appointment request was received.',
      response.status
    );
  }

  let result;

  try {
    result = await response.json();
  } catch {
    throw new AppointmentApiError(
      'Unable to verify the appointment submission response.',
      201
    );
  }

  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (
    typeof result?.appointmentId !== 'string' ||
    !uuidPattern.test(result.appointmentId)
  ) {
    throw new AppointmentApiError(
      'Unable to verify the appointment submission response.',
      201
    );
  }

  return {
    appointmentId: result.appointmentId,
  };
}
