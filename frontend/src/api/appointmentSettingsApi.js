const SETTINGS_ENDPOINT = '/api/appointments/settings';

function isValidTime(value) {
  return (
    typeof value === 'string' &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
  );
}

function timeToMinutes(value) {
  const [hours, minutes] = value.split(':').map(Number);

  return hours * 60 + minutes;
}

function isValidTimezone(value) {
  if (typeof value !== 'string' || !value.trim()) {
    return false;
  }

  try {
    new Intl.DateTimeFormat('en-GB', {
      timeZone: value,
    });

    return true;
  } catch {
    return false;
  }
}

function isValidSettings(settings) {
  if (!settings || typeof settings !== 'object') {
    return false;
  }

  if (
    !isValidTimezone(settings.timezone) ||
    !isValidTime(settings.consultationStart) ||
    !isValidTime(settings.consultationEnd)
  ) {
    return false;
  }

  const consultationDuration =
    timeToMinutes(settings.consultationEnd) -
    timeToMinutes(settings.consultationStart);

  return (
    consultationDuration > 0 &&

    Number.isSafeInteger(settings.slotIntervalMinutes) &&
    settings.slotIntervalMinutes > 0 &&
    settings.slotIntervalMinutes <= consultationDuration &&

    Number.isSafeInteger(settings.minimumLeadTimeMinutes) &&
    settings.minimumLeadTimeMinutes >= 0 &&

    Number.isSafeInteger(settings.maximumAdvanceBookingDays) &&
    settings.maximumAdvanceBookingDays >= 0
  );
}

export async function fetchAppointmentSettings(signal) {
  const response = await fetch(SETTINGS_ENDPOINT, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
    cache: 'no-store',
    signal,
  });

  if (!response.ok) {
    throw new Error(
      'Unable to retrieve appointment settings.'
    );
  }

  const settings = await response.json();

  if (!isValidSettings(settings)) {
    throw new Error(
      'Invalid appointment settings received.'
    );
  }

  return settings;
}
