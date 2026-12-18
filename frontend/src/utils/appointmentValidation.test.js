import { Temporal } from "@js-temporal/polyfill";
import { doctors } from "../test/fixtures/doctors";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { normalizeMobileNumber, validateAppointment } from "./appointmentValidation";

const settings = {
  timezone: "Asia/Kolkata",
  consultationStart: "10:00",
  consultationEnd: "16:00",
  sundayConsultationStart: "11:00",
  sundayConsultationEnd: "13:00",
  slotIntervalMinutes: 15,
  minimumLeadTimeMinutes: 30,
  maximumAdvanceBookingDays: 3,
  doctors,
};

const validForm = {
  firstName: "Dummy",
  lastName: "Patient",
  mobileNumber: "9876543210",
  doctorId: "DOC001",
  appointmentDate: "2026-12-10",
  appointmentTime: "10:15",
};

describe("Mobile number normalization", () => {
  it.each([
    "9876543210", "+919876543210", "919876543210",
    "09876543210", "+91 98765 43210",
    "98765-43210", "(98765) 43210",
  ])("normalizes %s correctly", (mobileNumber) => {
    expect(normalizeMobileNumber(mobileNumber)).toBe("9876543210");
  });
});

describe("Appointment validation", () => {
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

  it("accepts a valid appointment form", () => {
    expect(validateAppointment(validForm, settings)).toEqual({});
  });

  it.each([
    "firstName", "lastName", "mobileNumber",
    "doctorId", "appointmentDate", "appointmentTime",
  ])("rejects an empty %s field", (field) => {
    const errors = validateAppointment({ ...validForm, [field]: "" }, settings);
    expect(errors[field]).toBeTruthy();
  });

  it.each(["Patient123", "12345", "Patient@", "Patient!", "---", "   "])(
    "rejects invalid first name: %s", (firstName) => {
      const errors = validateAppointment({ ...validForm, firstName }, settings);
      expect(errors.firstName).toBeTruthy();
    },
  );

  it.each(["Anne-Marie", "O'Connor", "José", "अनिता", "ಮೀರಾ", "A. Kumar"])(
    "accepts valid name: %s", (firstName) => {
      const errors = validateAppointment({ ...validForm, firstName }, settings);
      expect(errors.firstName).toBeUndefined();
    },
  );

  it("rejects numbers in the last name", () => {
    expect(validateAppointment({
      ...validForm, lastName: "Patient123",
    }, settings).lastName).toBeTruthy();
  });

  it.each(["firstName", "lastName"])(
    "rejects %s longer than 100 characters", (field) => {
      expect(validateAppointment({
        ...validForm, [field]: "A".repeat(101),
      }, settings)[field]).toBeTruthy();
    },
  );

  it.each([
    "1234567890", "987654321", "98765432101",
    "abcdefghij", "+449876543210", "98765@43210",
  ])("rejects invalid mobile number: %s", (mobileNumber) => {
    expect(validateAppointment({
      ...validForm, mobileNumber,
    }, settings).mobileNumber).toBeTruthy();
  });

  it("rejects a mobile input longer than 32 characters", () => {
    expect(validateAppointment({
      ...validForm, mobileNumber: " ".repeat(23) + "9876543210",
    }, settings).mobileNumber).toBeTruthy();
  });

  it("accepts a formatted Indian mobile number", () => {
    expect(validateAppointment({
      ...validForm, mobileNumber: "+91 98765 43210",
    }, settings)).toEqual({});
  });

  it("rejects an unknown doctor", () => {
    expect(validateAppointment({
      ...validForm, doctorId: "INVALID_DOCTOR",
    }, settings).doctorId).toBeTruthy();
  });

  it.each([
    "invalid-date", "2026-02-30", "2026-12-08", "2026-12-13",
  ])("rejects invalid appointment date: %s", (appointmentDate) => {
    expect(validateAppointment({
      ...validForm, appointmentDate,
    }, settings).appointmentDate).toBeTruthy();
  });

  it.each(["09:45", "16:00", "10:10", "25:00", "invalid-time"])(
    "rejects invalid appointment time: %s", (appointmentTime) => {
      expect(validateAppointment({
        ...validForm, appointmentTime,
      }, settings).appointmentTime).toBeTruthy();
    },
  );

  it("rejects a same-day slot within the lead time", () => {
    expect(validateAppointment({
      ...validForm, appointmentDate: "2026-12-09",
      appointmentTime: "10:15",
    }, settings).appointmentTime).toBeTruthy();
  });

  it("accepts a slot at the exact lead-time boundary", () => {
    expect(validateAppointment({
      ...validForm, appointmentDate: "2026-12-09",
      appointmentTime: "10:30",
    }, settings)).toEqual({});
  });

  it("respects a configurable advance booking window", () => {
    expect(validateAppointment({
      ...validForm, appointmentDate: "2026-12-17",
    }, { ...settings, maximumAdvanceBookingDays: 7 })
      .appointmentDate).toBeTruthy();
  });

  it("respects a configurable slot interval", () => {
    expect(validateAppointment(validForm, {
      ...settings, slotIntervalMinutes: 30,
    }).appointmentTime).toBeTruthy();
  });

  it("respects configurable consultation hours", () => {
    expect(validateAppointment(validForm, {
      ...settings, consultationStart: "11:00",
    }).appointmentTime).toBeTruthy();
  });

  it("accepts an eligible Sunday consultation slot", () => {
    vi.setSystemTime(new Date("2026-12-11T04:30:00Z"));
    expect(validateAppointment({
      ...validForm, appointmentDate: "2026-12-13",
      appointmentTime: "11:15",
    }, settings)).toEqual({});
  });

  it.each(["10:45", "13:00"])(
    "rejects a time outside Sunday consultation hours: %s",
    (appointmentTime) => {
      vi.setSystemTime(new Date("2026-12-11T04:30:00Z"));
      expect(validateAppointment({
        ...validForm, appointmentDate: "2026-12-13", appointmentTime,
      }, settings).appointmentTime).toBeTruthy();
    },
  );
});
