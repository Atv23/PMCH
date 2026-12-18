import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  fetchAppointmentAvailability,
} from "./appointmentAvailabilityApi";

describe("Appointment availability API", () => {
  beforeEach(() => vi.stubGlobal("fetch", vi.fn()));
  afterEach(() => vi.unstubAllGlobals());

  const valid = {
    doctorId: "DOC001",
    date: "2027-01-16",
    bookedSlots: ["10:00"],
    unavailableSlots: ["10:15", "10:30"],
  };

  it("loads doctor/date-specific booked and unavailable slots", async () => {
    fetch.mockResolvedValue({
      ok: true, status: 200, json: async () => valid,
    });
    await expect(fetchAppointmentAvailability("DOC001", "2027-01-16"))
      .resolves.toEqual({
        bookedSlots: ["10:00"], unavailableSlots: ["10:15", "10:30"],
      });
    expect(fetch).toHaveBeenCalledExactlyOnceWith(
      "/api/appointments/availability?doctorId=DOC001&date=2027-01-16",
      expect.objectContaining({
        method: "GET", cache: "no-store",
        headers: { Accept: "application/json" },
      }),
    );
  });

  it("does not mix unavailable slots with booked slots", async () => {
    fetch.mockResolvedValue({ ok: true, status: 200, json: async () => ({
      ...valid, bookedSlots: ["10:15"], unavailableSlots: ["10:15"],
    }) });
    const result = await fetchAppointmentAvailability("DOC001", "2027-01-16");
    expect(result.bookedSlots).toEqual(["10:15"]);
    expect(result.unavailableSlots).toEqual(["10:15"]);
  });

  it("rejects HTTP errors without automatic retry", async () => {
    fetch.mockResolvedValue({ ok: false, status: 500 });
    await expect(fetchAppointmentAvailability("DOC001", "2027-01-16"))
      .rejects.toThrow();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("rejects invalid response payloads", async () => {
    fetch.mockResolvedValue({ ok: true, status: 200,
      json: async () => ({ doctorId: "DOC001", date: "2027-01-16",
        bookedSlots: ["10:00"], unavailableSlots: null }) });
    await expect(fetchAppointmentAvailability("DOC001", "2027-01-16"))
      .rejects.toThrow();
  });

  it("forwards abort signal", async () => {
    fetch.mockResolvedValue({ ok: true, status: 200, json: async () => valid });
    const controller = new AbortController();
    await fetchAppointmentAvailability("DOC001", "2027-01-16", controller.signal);
    expect(fetch.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
    expect(fetch.mock.calls[0][1].signal.aborted).toBe(false);
  });
});
