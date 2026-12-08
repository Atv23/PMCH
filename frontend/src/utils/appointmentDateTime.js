
import { appointmentSettings } from '../config/appointmentSettings';

function getISTParts(date = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: appointmentSettings.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });

  return Object.fromEntries(
    formatter
      .formatToParts(date)
      .map(({ type, value }) => [type, value])
  );
}

export function getTodayIST() {
  const { year, month, day } = getISTParts();

  return `${year}-${month}-${day}`;
}

export function getMaximumBookingDateIST() {
  const today = getTodayIST();

  const date = new Date(`${today}T00:00:00Z`);

  date.setUTCDate(
    date.getUTCDate() +
      appointmentSettings.maximumAdvanceBookingDays
  );

  return date.toISOString().slice(0, 10);
}

function timeToMinutes(time) {
  const [hours, minutes] = time.split(':').map(Number);

  return hours * 60 + minutes;
}

function minutesToTime(minutes) {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return `${String(hours).padStart(2, '0')}:${String(
    remainingMinutes
  ).padStart(2, '0')}`;
}

function formatTimeLabel(time) {
  const [hours, minutes] = time.split(':').map(Number);

  const period = hours >= 12 ? 'PM' : 'AM';
  const displayHour = hours % 12 || 12;

  return `${displayHour}:${String(minutes).padStart(
    2,
    '0'
  )} ${period}`;
}

export function generateTimeSlots(selectedDate) {
  if (
    !selectedDate ||
    selectedDate < getTodayIST() ||
    selectedDate > getMaximumBookingDateIST()
  ) {
    return [];
  }

  const now = Date.now();

  const earliestAllowedTime =
    now + appointmentSettings.minimumLeadTimeMinutes * 60_000;

  const start = timeToMinutes(
    appointmentSettings.consultationStart
  );

  const end = timeToMinutes(
    appointmentSettings.consultationEnd
  );

  const interval = appointmentSettings.slotIntervalMinutes;

  const slots = [];

  for (
    let minutes = start;
    minutes + interval <= end;
    minutes += interval
  ) {
    const time = minutesToTime(minutes);

    const slotTimestamp = Date.parse(
      `${selectedDate}T${time}:00+05:30`
    );

    if (
      !Number.isFinite(slotTimestamp) ||
      slotTimestamp <= now ||
      slotTimestamp < earliestAllowedTime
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
