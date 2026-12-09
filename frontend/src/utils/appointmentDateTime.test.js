import { Temporal } from '@js-temporal/polyfill';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import {
  getTodayInHospitalTimezone,
  getMaximumBookingDate,
  generateTimeSlots,
  buildAppointmentDateTime,
} from './appointmentDateTime';

const settings = {
  timezone: 'Asia/Kolkata',
  consultationStart: '09:00',
  consultationEnd: '18:00',
  slotIntervalMinutes: 15,
  minimumLeadTimeMinutes: 30,
  maximumAdvanceBookingDays: 60,
};

describe('Appointment date and time utilities', () => {
  beforeEach(() => {
    vi.useFakeTimers();

    // 10:00 AM IST on 9 December 2026
    vi.setSystemTime(new Date('2026-12-09T04:30:00Z'));

    vi.spyOn(Temporal.Now, 'instant').mockImplementation(() =>
      Temporal.Instant.fromEpochMilliseconds(Date.now())
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('returns the current hospital date', () => {
    expect(getTodayInHospitalTimezone(settings))
      .toBe('2026-12-09');
  });

  it('uses the hospital timezone instead of UTC', () => {
    vi.setSystemTime(new Date('2026-12-09T20:00:00Z'));

    expect(getTodayInHospitalTimezone(settings))
      .toBe('2026-12-10');
  });

  it('calculates the maximum booking date', () => {
    expect(getMaximumBookingDate(settings))
      .toBe('2027-02-07');
  });

  it('respects a configurable booking window', () => {
    expect(
      getMaximumBookingDate({
        ...settings,
        maximumAdvanceBookingDays: 7,
      })
    ).toBe('2026-12-16');
  });

  it('returns no slots when no date is selected', () => {
    expect(generateTimeSlots('', settings)).toEqual([]);
  });

  it('returns no slots for an invalid date', () => {
    expect(
      generateTimeSlots('invalid-date', settings)
    ).toEqual([]);
  });

  it('returns no slots for a past date', () => {
    expect(
      generateTimeSlots('2026-12-08', settings)
    ).toEqual([]);
  });

  it('returns no slots beyond the booking window', () => {
    expect(
      generateTimeSlots('2027-02-08', settings)
    ).toEqual([]);
  });

  it('allows the maximum booking date', () => {
    expect(
      generateTimeSlots('2027-02-07', settings)
    ).toHaveLength(36);
  });

  it('generates 36 slots for a future date', () => {
    expect(
      generateTimeSlots('2026-12-10', settings)
    ).toHaveLength(36);
  });

  it('generates the correct first slot', () => {
    const slots = generateTimeSlots(
      '2026-12-10',
      settings
    );

    expect(slots[0]).toEqual({
      value: '09:00',
      label: '9:00 AM',
    });
  });

  it('generates the correct final slot', () => {
    const slots = generateTimeSlots(
      '2026-12-10',
      settings
    );

    expect(slots.at(-1)).toEqual({
      value: '17:45',
      label: '5:45 PM',
    });
  });

  it('excludes elapsed slots and respects lead time', () => {
    const slots = generateTimeSlots(
      '2026-12-09',
      settings
    );

    expect(slots[0].value).toBe('10:30');
    expect(slots).toHaveLength(30);
  });

  it('respects a configurable minimum lead time', () => {
    const slots = generateTimeSlots('2026-12-09', {
      ...settings,
      minimumLeadTimeMinutes: 120,
    });

    expect(slots[0].value).toBe('12:00');
  });

  it('returns no slots after consultation hours', () => {
    vi.setSystemTime(new Date('2026-12-09T13:00:00Z'));

    expect(
      generateTimeSlots('2026-12-09', settings)
    ).toEqual([]);
  });

  it('respects configurable consultation hours and intervals', () => {
    const slots = generateTimeSlots('2026-12-10', {
      ...settings,
      consultationStart: '10:00',
      consultationEnd: '17:00',
      slotIntervalMinutes: 30,
    });

    expect(slots).toHaveLength(14);
    expect(slots[0].value).toBe('10:00');
    expect(slots.at(-1).value).toBe('16:30');
  });

  it('rejects a zero-minute slot interval', () => {
    expect(
      generateTimeSlots('2026-12-10', {
        ...settings,
        slotIntervalMinutes: 0,
      })
    ).toEqual([]);
  });

  it('builds an appointment timestamp with the IST offset', () => {
    expect(
      buildAppointmentDateTime(
        '2026-12-10',
        '09:15',
        settings
      )
    ).toBe('2026-12-10T09:15:00+05:30');
  });

  it('builds timestamps using a configurable timezone', () => {
    expect(
      buildAppointmentDateTime(
        '2026-12-10',
        '09:15',
        {
          ...settings,
          timezone: 'Asia/Dubai',
        }
      )
    ).toBe('2026-12-10T09:15:00+04:00');
  });
});
