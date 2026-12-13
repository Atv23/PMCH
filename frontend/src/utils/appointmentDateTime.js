import { Temporal } from "@js-temporal/polyfill";

export function getTodayInHospitalTimezone(settings) {
  return Temporal.Now.plainDateISO(settings.timezone).toString();
}

export function getMaximumBookingDate(settings) {
  return Temporal.Now.plainDateISO(settings.timezone)
    .add({
      days: settings.maximumAdvanceBookingDays,
    })
    .toString();
}

function timeToMinutes(time) {
  const [hours, minutes] = time.split(":").map(Number);

  return hours * 60 + minutes;
}

function minutesToTime(totalMinutes) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

function formatTimeLabel(time) {
  const [hours, minutes] = time.split(":").map(Number);

  const period = hours >= 12 ? "PM" : "AM";
  const displayHours = hours % 12 || 12;

  return `${displayHours}:${String(minutes).padStart(2, "0")} ${period}`;
}

function createZonedAppointmentTime(date, time, settings) {
  return Temporal.PlainDateTime.from(`${date}T${time}:00`).toZonedDateTime(
    settings.timezone,
    {
      disambiguation: "reject",
    },
  );
}

export function buildAppointmentDateTime(date, time, settings) {
  return createZonedAppointmentTime(date, time, settings).toString({
    timeZoneName: "never",
    calendarName: "never",
    smallestUnit: "second",
  });
}

export function generateTimeSlots(selectedDate, settings) {
  if (!selectedDate) {
    return [];
  }

  const now = Temporal.Now.instant();

  const today = now.toZonedDateTimeISO(settings.timezone).toPlainDate();

  const maximumBookingDate = today.add({
    days: settings.maximumAdvanceBookingDays,
  });

  let appointmentDate;

  try {
    appointmentDate = Temporal.PlainDate.from(selectedDate);
  } catch {
    return [];
  }

  if (
    Temporal.PlainDate.compare(appointmentDate, today) < 0 ||
    Temporal.PlainDate.compare(appointmentDate, maximumBookingDate) > 0
  ) {
    return [];
  }

  const earliestAllowedTime = now.add({
    minutes: settings.minimumLeadTimeMinutes,
  });

  const isSunday = appointmentDate.dayOfWeek === 7;

  const start = timeToMinutes(
    isSunday ? settings.sundayConsultationStart : settings.consultationStart,
  );

  const end = timeToMinutes(
    isSunday ? settings.sundayConsultationEnd : settings.consultationEnd,
  );

  const interval = settings.slotIntervalMinutes;

  if (!Number.isInteger(interval) || interval <= 0) {
    return [];
  }

  const slots = [];

  for (let minutes = start; minutes + interval <= end; minutes += interval) {
    const time = minutesToTime(minutes);

    let slotInstant;

    try {
      slotInstant = createZonedAppointmentTime(
        selectedDate,
        time,
        settings,
      ).toInstant();
    } catch {
      continue;
    }

    if (
      Temporal.Instant.compare(slotInstant, now) <= 0 ||
      Temporal.Instant.compare(slotInstant, earliestAllowedTime) < 0
    ) {
      continue;
    }

    slots.push({
      value: time,
      label: formatTimeLabel(time),
    });
  }

  return slots;
}
