const SETTINGS_ENDPOINT = "/api/appointments/settings";

function isValidTime(value) {
  return typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function timeToMinutes(value) {
  const [hours, minutes] = value.split(":").map(Number);

  return hours * 60 + minutes;
}

function isValidTimezone(value) {
  if (typeof value !== "string" || !value.trim()) {
    return false;
  }

  try {
    new Intl.DateTimeFormat("en-GB", {
      timeZone: value,
    });

    return true;
  } catch {
    return false;
  }
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function isValidDoctorCatalogue(doctors) {
  if (!Array.isArray(doctors) || doctors.length === 0) {
    return false;
  }

  const ids = new Set();

  for (const doctor of doctors) {
    if (
      !doctor ||
      typeof doctor !== "object" ||
      !isNonEmptyString(doctor.id) ||
      doctor.id !== doctor.id.trim() ||
      !isNonEmptyString(doctor.name) ||
      !isNonEmptyString(doctor.specialization) ||
      ids.has(doctor.id)
    ) {
      return false;
    }

    ids.add(doctor.id);
  }

  return true;
}

function isValidSettings(settings) {
  if (!settings || typeof settings !== "object") {
    return false;
  }

  if (
    !isValidTimezone(settings.timezone) ||
    !isValidTime(settings.consultationStart) ||
    !isValidTime(settings.consultationEnd) ||
    !isValidTime(settings.sundayConsultationStart) ||
    !isValidTime(settings.sundayConsultationEnd)
  ) {
    return false;
  }

  const consultationDuration =
    timeToMinutes(settings.consultationEnd) -
    timeToMinutes(settings.consultationStart);

  const sundayConsultationDuration =
    timeToMinutes(settings.sundayConsultationEnd) -
    timeToMinutes(settings.sundayConsultationStart);

  return (
    consultationDuration > 0 &&
    sundayConsultationDuration > 0 &&
    Number.isSafeInteger(settings.slotIntervalMinutes) &&
    settings.slotIntervalMinutes > 0 &&
    settings.slotIntervalMinutes <= consultationDuration &&
    settings.slotIntervalMinutes <= sundayConsultationDuration &&
    Number.isSafeInteger(settings.minimumLeadTimeMinutes) &&
    settings.minimumLeadTimeMinutes >= 0 &&
    Number.isSafeInteger(settings.maximumAdvanceBookingDays) &&
    settings.maximumAdvanceBookingDays >= 0 &&
    isValidDoctorCatalogue(settings.doctors)
  );
}

export async function fetchAppointmentSettings(signal) {
  const response = await fetch(SETTINGS_ENDPOINT, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
    signal,
  });

  if (!response.ok) {
    throw new Error("Unable to retrieve appointment settings.");
  }

  const settings = await response.json();

  if (!isValidSettings(settings)) {
    throw new Error("Invalid appointment settings received.");
  }

  return settings;
}
