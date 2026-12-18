import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AppointmentApiError, submitAppointment } from "./appointmentApi";

const validPayload = {
  firstName: "Dummy",
  lastName: "Patient",
  mobileNumber: "9876543210",
  doctorId: "DOC001",
  appointmentTime: "2026-12-10T09:15:00+05:30",
};

const appointmentId = "12345678-1234-4234-8234-123456789abc";

const idempotencyKey = "87654321-4321-4321-8321-123456789abc";

const uncertainOutcomeMessage =
  "Unable to verify whether your appointment request was received.";

const invalidResponseMessage =
  "Unable to verify the appointment submission response.";

function mockCreatedResponse(
  body = {
    appointmentId,
    message: "Appointment request submitted successfully.",
  },
) {
  fetch.mockResolvedValue({
    ok: true,
    status: 201,
    json: async () => body,
  });
}

describe("Appointment submission API", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns the appointment ID after HTTP 201", async () => {
    mockCreatedResponse();

    await expect(
      submitAppointment(validPayload, idempotencyKey),
    ).resolves.toEqual({ appointmentId });
  });

  it("uses the correct endpoint and POST request options", async () => {
    mockCreatedResponse();

    await submitAppointment(validPayload, idempotencyKey);

    expect(fetch).toHaveBeenCalledExactlyOnceWith("/api/appointments", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify(validPayload),
      signal: expect.any(AbortSignal),
    });
  });

  it("returns only the appointment ID from the response", async () => {
    mockCreatedResponse({
      appointmentId,
      message: "Request received.",
      unexpectedField: "unexpected-value",
    });

    await expect(
      submitAppointment(validPayload, idempotencyKey),
    ).resolves.toEqual({ appointmentId });
  });

  it("accepts an uppercase UUID", async () => {
    const uppercaseId = appointmentId.toUpperCase();

    mockCreatedResponse({
      appointmentId: uppercaseId,
    });

    await expect(
      submitAppointment(validPayload, idempotencyKey),
    ).resolves.toEqual({
      appointmentId: uppercaseId,
    });
  });

  it("handles HTTP 400 as a rejected request", async () => {
    fetch.mockResolvedValue({
      ok: false,
      status: 400,
    });

    await expect(
      submitAppointment(validPayload, idempotencyKey),
    ).rejects.toMatchObject({
      name: "AppointmentApiError",
      status: 400,
      message:
        "The appointment request contains invalid details or the selected time is no longer valid.",
    });

    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it.each([401, 403, 404, 409, 429, 500, 502, 503, 504])(
    "handles HTTP %s without reporting success or retrying",
    async (status) => {
      fetch.mockResolvedValue({
        ok: false,
        status,
      });

      await expect(
        submitAppointment(validPayload, idempotencyKey),
      ).rejects.toMatchObject({
        name: "AppointmentApiError",
        status,
        message:
          status === 409
            ? "The appointment request conflicts with an existing request."
            : uncertainOutcomeMessage,
        code: null,
      });

      expect(fetch).toHaveBeenCalledTimes(1);
    },
  );

  it("handles HTTP 409 without reporting success or retrying", async () => {
    fetch.mockResolvedValue({
      ok: false,
      status: 409,
      json: async () => ({ code: "SLOT_UNAVAILABLE" }),
    });

    await expect(
      submitAppointment(validPayload, idempotencyKey),
    ).rejects.toMatchObject({
      name: "AppointmentApiError",
      status: 409,
      code: "SLOT_UNAVAILABLE",
      message: "The appointment request conflicts with an existing request.",
    });

    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it.each([200, 202, 204])(
    "does not treat HTTP %s as successful creation",
    async (status) => {
      fetch.mockResolvedValue({
        ok: true,
        status,
      });

      await expect(
        submitAppointment(validPayload, idempotencyKey),
      ).rejects.toMatchObject({
        status,
        message: uncertainOutcomeMessage,
      });

      expect(fetch).toHaveBeenCalledTimes(1);
    },
  );

  it("handles network failure without automatically retrying", async () => {
    fetch.mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(
      submitAppointment(validPayload, idempotencyKey),
    ).rejects.toMatchObject({
      name: "AppointmentApiError",
      status: null,
      message: uncertainOutcomeMessage,
    });

    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("throws an AppointmentApiError on network failure", async () => {
    fetch.mockRejectedValue(new TypeError("Connection lost"));

    await expect(
      submitAppointment(validPayload, idempotencyKey),
    ).rejects.toBeInstanceOf(AppointmentApiError);
  });

  it("handles malformed JSON after HTTP 201", async () => {
    fetch.mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => {
        throw new SyntaxError("Invalid JSON");
      },
    });

    await expect(
      submitAppointment(validPayload, idempotencyKey),
    ).rejects.toMatchObject({
      status: 201,
      message: invalidResponseMessage,
    });

    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it.each([
    null,
    {},
    [],
    { appointmentId: null },
    { appointmentId: 12345 },
    { appointmentId: "" },
    { appointmentId: "invalid-uuid" },
    { appointmentId: "12345678-1234-4234-8234" },
    { appointmentId: "zzzzzzzz-1234-4234-8234-123456789abc" },
  ])("rejects invalid appointment creation response %#", async (body) => {
    mockCreatedResponse(body);

    await expect(
      submitAppointment(validPayload, idempotencyKey),
    ).rejects.toMatchObject({
      status: 201,
      message: invalidResponseMessage,
    });

    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("does not expose raw network error details", async () => {
    fetch.mockRejectedValue(new Error("Internal infrastructure error"));

    await expect(
      submitAppointment(validPayload, idempotencyKey),
    ).rejects.toThrow(uncertainOutcomeMessage);
  });

  it("does not modify the original appointment payload", async () => {
    const payload = Object.freeze({
      ...validPayload,
    });

    mockCreatedResponse();

    await submitAppointment(payload, idempotencyKey);

    expect(payload).toEqual(validPayload);
  });
});
