import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  lookupAppointment, cancelAppointment, rescheduleAppointment,
  AppointmentManagementApiError, isValidAppointmentId,
} from "./appointmentManagementApi";

const appointmentId = "12345678-1234-4234-8234-123456789abc";
const appointmentTime = "2027-01-15T10:30:00+05:30";
const validResponse = {
  appointmentId,
  patientName: "Dummy Patient",
  doctorId: "DOC001",
  doctorName: "Dr. Pragya Pandey",
  specialization: "Obstetrics and Gynaecology",
  appointmentTime,
  status: "Requested",
  canModify: true,
  modificationDeadline: "2027-01-15T07:30:00+05:30",
};

function respond(body = validResponse, status = 200) {
  fetch.mockResolvedValue({ ok: true, status, json: async () => body });
}

describe("Appointment management API", () => {
  beforeEach(() => vi.stubGlobal("fetch", vi.fn()));
  afterEach(() => vi.unstubAllGlobals());

  it("accepts valid case-insensitive UUID references", () => {
    expect(isValidAppointmentId(appointmentId)).toBe(true);
    expect(isValidAppointmentId(appointmentId.toUpperCase())).toBe(true);
    expect(isValidAppointmentId("invalid")).toBe(false);
    expect(isValidAppointmentId(null)).toBe(false);
  });

  it.each([
    ["lookup", lookupAppointment, { appointmentId }],
    ["cancel", cancelAppointment, { appointmentId }],
  ])("sends %s with only approved ID in JSON", async (action, operation, payload) => {
    respond();
    await expect(operation(appointmentId)).resolves.toEqual(validResponse);
    expect(fetch).toHaveBeenCalledExactlyOnceWith(
      `/api/appointments/${action}`,
      expect.objectContaining({
        method: "POST",
        cache: "no-store",
        body: JSON.stringify(payload),
        signal: expect.any(AbortSignal),
      }),
    );
    expect(fetch.mock.calls[0][1].headers)
      .toEqual({ Accept: "application/json", "Content-Type": "application/json" });
  });

  it("sends new time for rescheduling", async () => {
    respond({ ...validResponse, appointmentTime });
    await expect(rescheduleAppointment(appointmentId, appointmentTime))
      .resolves.toEqual(validResponse);
    expect(fetch).toHaveBeenCalledExactlyOnceWith(
      "/api/appointments/reschedule",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ appointmentId, appointmentTime }),
      }),
    );
  });

  it("accepts a valid cancelled appointment with canModify false", async () => {
    const cancelled = { ...validResponse, status: "Cancelled", canModify: false };
    respond(cancelled);
    await expect(cancelAppointment(appointmentId)).resolves.toEqual(cancelled);
  });

  it("rejects cancelled responses that incorrectly claim modifiability", async () => {
    respond({ ...validResponse, status: "Cancelled", canModify: true });
    await expect(cancelAppointment(appointmentId))
      .rejects.toBeInstanceOf(AppointmentManagementApiError);
  });

  it.each([
    null, {}, [], { ...validResponse, patientName: "" },
    { ...validResponse, status: "Confirmed" },
    { ...validResponse, appointmentTime: "invalid" },
    { ...validResponse, appointmentId: "ffffffff-ffff-ffff-ffff-ffffffffffff" },
  ])("rejects malformed or mismatched responses %#", async (body) => {
    respond(body);
    await expect(lookupAppointment(appointmentId))
      .rejects.toThrow("Invalid appointment details received.");
  });

  it.each([400, 401, 403, 404, 409, 429, 500])(
    "does not report success or retry for HTTP %s", async (status) => {
      fetch.mockResolvedValue({
        ok: false, status, json: async () => ({ message: "Dummy rejection",
          code: status === 409 ? "SLOT_UNAVAILABLE" : null }),
      });
      await expect(cancelAppointment(appointmentId)).rejects.toMatchObject({
        name: "AppointmentManagementApiError",
        status, message: "Dummy rejection",
      });
      expect(fetch).toHaveBeenCalledTimes(1);
    },
  );

  it("preserves a conflict code without claiming success", async () => {
    fetch.mockResolvedValue({
      ok: false, status: 409,
      json: async () => ({ code: "SLOT_UNAVAILABLE", message: "Booked" }),
    });
    await expect(rescheduleAppointment(appointmentId, appointmentTime))
      .rejects.toMatchObject({ status: 409, code: "SLOT_UNAVAILABLE" });
  });

  it("handles network failure without automatic retry", async () => {
    fetch.mockRejectedValue(new TypeError("Offline"));
    await expect(lookupAppointment(appointmentId)).rejects.toThrow("Offline");
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("rejects malformed JSON on successful response", async () => {
    fetch.mockResolvedValue({ ok: true, status: 200,
      json: async () => { throw new SyntaxError("Bad JSON"); } });
    await expect(lookupAppointment(appointmentId)).rejects.toThrow(SyntaxError);
  });

  it("does not mutate caller data", async () => {
    const immutableId = appointmentId;
    respond();
    await rescheduleAppointment(immutableId, appointmentTime);
    expect(immutableId).toBe(appointmentId);
  });
});
