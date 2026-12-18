import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchAppointmentSettings } from "./appointmentSettingsApi";
import { doctors } from "../test/fixtures/doctors";

const validSettings = {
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

function mockSettingsResponse(settings = validSettings) {
  fetch.mockResolvedValue({ ok: true, status: 200, json: async () => settings });
}

describe("Appointment settings API", () => {
  beforeEach(() => vi.stubGlobal("fetch", vi.fn()));
  afterEach(() => vi.unstubAllGlobals());

  it("retrieves valid appointment settings", async () => {
    mockSettingsResponse();
    await expect(fetchAppointmentSettings()).resolves.toEqual(validSettings);
  });

  it("uses the correct endpoint and request options", async () => {
    mockSettingsResponse();
    await fetchAppointmentSettings();
    expect(fetch).toHaveBeenCalledExactlyOnceWith("/api/appointments/settings", {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: undefined,
    });
  });

  it("forwards the abort signal", async () => {
    mockSettingsResponse();
    const controller = new AbortController();
    await fetchAppointmentSettings(controller.signal);
    expect(fetch).toHaveBeenCalledWith(
      "/api/appointments/settings",
      expect.objectContaining({ signal: controller.signal }),
    );
  });

  it("accepts customized backend settings", async () => {
    const custom = {
      ...validSettings,
      timezone: "Asia/Dubai",
      consultationStart: "10:00",
      consultationEnd: "17:00",
      sundayConsultationStart: "09:00",
      sundayConsultationEnd: "12:00",
      slotIntervalMinutes: 30,
      minimumLeadTimeMinutes: 120,
      maximumAdvanceBookingDays: 45,
    };
    mockSettingsResponse(custom);
    await expect(fetchAppointmentSettings()).resolves.toEqual(custom);
  });

  it.each([400, 404, 500, 503])("rejects HTTP %s responses", async (status) => {
    fetch.mockResolvedValue({ ok: false, status });
    await expect(fetchAppointmentSettings()).rejects.toThrow(
      "Unable to retrieve appointment settings.",
    );
  });

  it("rejects a network failure without retrying", async () => {
    fetch.mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(fetchAppointmentSettings()).rejects.toThrow();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("rejects malformed JSON responses", async () => {
    fetch.mockResolvedValue({
      ok: true, status: 200,
      json: async () => { throw new SyntaxError("Invalid JSON"); },
    });
    await expect(fetchAppointmentSettings()).rejects.toThrow();
  });

  it.each([null, [], {}, "invalid-settings"])(
    "rejects invalid response body %#", async (body) => {
      mockSettingsResponse(body);
      await expect(fetchAppointmentSettings()).rejects.toThrow(
        "Invalid appointment settings received.",
      );
    },
  );

  it.each(Object.keys(validSettings))("rejects missing field: %s", async (field) => {
    const incomplete = { ...validSettings };
    delete incomplete[field];
    mockSettingsResponse(incomplete);
    await expect(fetchAppointmentSettings()).rejects.toThrow(
      "Invalid appointment settings received.",
    );
  });

  it.each([
    ["timezone", "Invalid/Timezone"],
    ["timezone", ""],
    ["consultationStart", "25:00"],
    ["consultationStart", "9:00"],
    ["consultationEnd", "18:60"],
    ["consultationEnd", "09:00"],
    ["consultationEnd", "08:00"],
    ["sundayConsultationStart", "25:00"],
    ["sundayConsultationStart", "13:00"],
    ["sundayConsultationEnd", "10:00"],
    ["sundayConsultationEnd", "11:00"],
    ["slotIntervalMinutes", 0],
    ["slotIntervalMinutes", -15],
    ["slotIntervalMinutes", 15.5],
    ["slotIntervalMinutes", 600],
    ["slotIntervalMinutes", "15"],
    ["minimumLeadTimeMinutes", -1],
    ["minimumLeadTimeMinutes", 30.5],
    ["minimumLeadTimeMinutes", "30"],
    ["maximumAdvanceBookingDays", -1],
    ["maximumAdvanceBookingDays", 60.5],
    ["maximumAdvanceBookingDays", "60"],
    ["doctors", null],
    ["doctors", {}],
    ["doctors", []],
    ["doctors", [null]],
    ["doctors", [{ ...doctors[0], id: "" }]],
    ["doctors", [{ ...doctors[0], id: " DOC001" }]],
    ["doctors", [{ ...doctors[0], name: "" }]],
    ["doctors", [{ ...doctors[0], specialization: "" }]],
    ["doctors", [doctors[0], doctors[0]]],
  ])("rejects invalid setting: %s = %s", async (field, value) => {
    mockSettingsResponse({ ...validSettings, [field]: value });
    await expect(fetchAppointmentSettings()).rejects.toThrow(
      "Invalid appointment settings received.",
    );
  });

  it("rejects a slot interval longer than the Sunday OPD", async () => {
    mockSettingsResponse({
      ...validSettings,
      slotIntervalMinutes: 180,
    });
    await expect(fetchAppointmentSettings()).rejects.toThrow(
      "Invalid appointment settings received.",
    );
  });

  it("accepts zero minimum lead time", async () => {
    const settings = { ...validSettings, minimumLeadTimeMinutes: 0 };
    mockSettingsResponse(settings);
    await expect(fetchAppointmentSettings()).resolves.toEqual(settings);
  });

  it("accepts a same-day-only booking window", async () => {
    const settings = { ...validSettings, maximumAdvanceBookingDays: 0 };
    mockSettingsResponse(settings);
    await expect(fetchAppointmentSettings()).resolves.toEqual(settings);
  });
});
