import { Temporal } from "@js-temporal/polyfill";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getTodayInHospitalTimezone, getMaximumBookingDate,
  generateTimeSlots, buildAppointmentDateTime,
} from "./appointmentDateTime";

const settings = {
  timezone: "Asia/Kolkata",
  consultationStart: "10:00",
  consultationEnd: "16:00",
  sundayConsultationStart: "11:00",
  sundayConsultationEnd: "13:00",
  slotIntervalMinutes: 15,
  minimumLeadTimeMinutes: 30,
  maximumAdvanceBookingDays: 3,
};

describe("Appointment date and time utilities", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-09T04:30:00Z"));
    vi.spyOn(Temporal.Now, "instant").mockImplementation(() =>
      Temporal.Instant.fromEpochMilliseconds(Date.now()),
    );
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("returns the current hospital date", () => {
    expect(getTodayInHospitalTimezone(settings)).toBe("2026-12-09");
  });

  it("uses the hospital timezone instead of UTC", () => {
    vi.setSystemTime(new Date("2026-12-09T20:00:00Z"));
    expect(getTodayInHospitalTimezone(settings)).toBe("2026-12-10");
  });

  it("calculates the maximum booking date", () => {
    expect(getMaximumBookingDate(settings)).toBe("2026-12-12");
  });

  it("respects a configurable booking window", () => {
    expect(getMaximumBookingDate({
      ...settings, maximumAdvanceBookingDays: 7,
    })).toBe("2026-12-16");
  });

  it("returns no slots when no date is selected", () => {
    expect(generateTimeSlots("", settings)).toEqual([]);
  });

  it("returns no slots for an invalid date", () => {
    expect(generateTimeSlots("invalid-date", settings)).toEqual([]);
  });

  it("returns no slots for a past date", () => {
    expect(generateTimeSlots("2026-12-08", settings)).toEqual([]);
  });

  it("returns no slots beyond the booking window", () => {
    expect(generateTimeSlots("2026-12-13", settings)).toEqual([]);
  });

  it("allows the maximum booking date", () => {
    expect(generateTimeSlots("2026-12-12", settings)).toHaveLength(24);
  });

  it("generates 24 slots for a regular future date", () => {
    expect(generateTimeSlots("2026-12-10", settings)).toHaveLength(24);
  });

  it("generates the correct first slot", () => {
    expect(generateTimeSlots("2026-12-10", settings)[0])
      .toEqual({ value: "10:00", label: "10:00 AM" });
  });

  it("generates the correct final slot", () => {
    expect(generateTimeSlots("2026-12-10", settings).at(-1))
      .toEqual({ value: "15:45", label: "3:45 PM" });
  });

  it("excludes elapsed slots and respects lead time", () => {
    const slots = generateTimeSlots("2026-12-09", settings);
    expect(slots[0].value).toBe("10:30");
    expect(slots).toHaveLength(22);
  });

  it("respects a configurable minimum lead time", () => {
    const slots = generateTimeSlots("2026-12-09", {
      ...settings, minimumLeadTimeMinutes: 120,
    });
    expect(slots[0].value).toBe("12:00");
  });

  it("returns no slots after consultation hours", () => {
    vi.setSystemTime(new Date("2026-12-09T13:00:00Z"));
    expect(generateTimeSlots("2026-12-09", settings)).toEqual([]);
  });

  it("respects configurable consultation hours and intervals", () => {
    const slots = generateTimeSlots("2026-12-10", {
      ...settings, consultationStart: "10:00",
      consultationEnd: "17:00", slotIntervalMinutes: 30,
    });
    expect(slots).toHaveLength(14);
    expect(slots[0].value).toBe("10:00");
    expect(slots.at(-1).value).toBe("16:30");
  });

  it("rejects a zero-minute slot interval", () => {
    expect(generateTimeSlots("2026-12-10", {
      ...settings, slotIntervalMinutes: 0,
    })).toEqual([]);
  });

  it("builds an appointment timestamp with the IST offset", () => {
    expect(buildAppointmentDateTime("2026-12-10", "10:15", settings))
      .toBe("2026-12-10T10:15:00+05:30");
  });

  it("builds timestamps using a configurable timezone", () => {
    expect(buildAppointmentDateTime("2026-12-10", "10:15", {
      ...settings, timezone: "Asia/Dubai",
    })).toBe("2026-12-10T10:15:00+04:00");
  });

  it("uses shortened Sunday consultation hours", () => {
    vi.setSystemTime(new Date("2026-12-11T04:30:00Z"));
    const slots = generateTimeSlots("2026-12-13", settings);
    expect(slots).toHaveLength(8);
    expect(slots[0]).toEqual({ value: "11:00", label: "11:00 AM" });
    expect(slots.at(-1)).toEqual({ value: "12:45", label: "12:45 PM" });
  });

  it("applies Sunday lead time and rejects slots after Sunday end", () => {
    vi.setSystemTime(new Date("2026-12-13T05:30:00Z")); // 11:00 IST Sunday
    const slots = generateTimeSlots("2026-12-13", settings);
    expect(slots[0].value).toBe("11:30");
    expect(slots.some((slot) => slot.value === "13:00")).toBe(false);
  });
});
