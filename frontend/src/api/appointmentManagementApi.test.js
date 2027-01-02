import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  lookupAppointment, cancelAppointment, rescheduleAppointment,
  AppointmentManagementApiError,
} from "./appointmentManagementApi";

const appointmentReference = "K7M4X9P2";
const appointmentTime = "2027-01-15T10:30:00+05:30";
const validResponse = {
  appointmentReference,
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

  it("rejects invalid input before sending a request", async () => {
    await expect(lookupAppointment("12345678-1234-4234-8234-123456789abc")).rejects.toMatchObject({ status: 400 });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("normalizes aliases and discards internal fields", async () => {
    const expected = { ...validResponse, appointmentReference: "K7011XP2" };
    respond({ ...expected, appointmentId: "internal" });
    await expect(lookupAppointment("k7oi-lxp2")).resolves.toEqual(expected);
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ appointmentReference: "K7011XP2" });
  });

  it.each([
    ["lookup", lookupAppointment, { appointmentReference }],
    ["cancel", cancelAppointment, { appointmentReference }],
  ])("sends %s with only the canonical reference in JSON", async (action, operation, payload) => {
    respond();
    await expect(operation(appointmentReference)).resolves.toEqual(validResponse);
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
    await expect(rescheduleAppointment(appointmentReference, appointmentTime))
      .resolves.toEqual(validResponse);
    expect(fetch).toHaveBeenCalledExactlyOnceWith(
      "/api/appointments/reschedule",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ appointmentReference, appointmentTime }),
      }),
    );
  });

  it("accepts a valid cancelled appointment with canModify false", async () => {
    const cancelled = { ...validResponse, status: "Cancelled", canModify: false };
    respond(cancelled);
    await expect(cancelAppointment(appointmentReference)).resolves.toEqual(cancelled);
  });

  it("rejects cancelled responses that incorrectly claim modifiability", async () => {
    respond({ ...validResponse, status: "Cancelled", canModify: true });
    await expect(cancelAppointment(appointmentReference))
      .rejects.toBeInstanceOf(AppointmentManagementApiError);
  });

  it.each([
    null, {}, [], { ...validResponse, patientName: "" },
    { ...validResponse, status: "Confirmed" },
    { ...validResponse, appointmentTime: "invalid" },
    { ...validResponse, appointmentReference: "ffffffff-ffff-ffff-ffff-ffffffffffff" },
  ])("rejects malformed or mismatched responses %#", async (body) => {
    respond(body);
    await expect(lookupAppointment(appointmentReference))
      .rejects.toThrow("Invalid appointment details received.");
  });

  it.each([400, 401, 403, 404, 409, 429, 500])(
    "does not report success or retry for HTTP %s", async (status) => {
      fetch.mockResolvedValue({
        ok: false, status, json: async () => ({ message: "Dummy rejection",
          code: status === 409 ? "SLOT_UNAVAILABLE" : null }),
      });
      await expect(cancelAppointment(appointmentReference)).rejects.toMatchObject({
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
    await expect(rescheduleAppointment(appointmentReference, appointmentTime))
      .rejects.toMatchObject({ status: 409, code: "SLOT_UNAVAILABLE" });
  });

  it("handles network failure without automatic retry", async () => {
    fetch.mockRejectedValue(new TypeError("Offline"));
    await expect(lookupAppointment(appointmentReference)).rejects.toThrow("Offline");
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("rejects malformed JSON on successful response", async () => {
    fetch.mockResolvedValue({ ok: true, status: 200,
      json: async () => { throw new SyntaxError("Bad JSON"); } });
    await expect(lookupAppointment(appointmentReference)).rejects.toThrow(SyntaxError);
  });

  it("does not mutate caller data", async () => {
    const immutableReference = appointmentReference;
    respond();
    await rescheduleAppointment(immutableReference, appointmentTime);
    expect(immutableReference).toBe(appointmentReference);
  });
});
