import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  fetchStaffAccessStatus, verifyStaffAccess,
  loginStaff, fetchStaffAccount, logoutStaff,
  fetchStaffAppointments, fetchStaffAvailability,
  createAvailabilityBlock, removeAvailabilityBlock,
  STAFF_SESSION_ACTIVITY_EVENT,
} from "./staffApi";

const csrf = { headerName: "X-CSRF-TOKEN", token: "test-token", parameterName: "_csrf" };
function ok(data = {}, status = 200) {
  return { ok: true, status, json: async () => data };
}

describe("Staff API security and session handling", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("fetches the current account with same-origin credentials and no cache", async () => {
    fetch.mockResolvedValue(ok({ username: "doctor", roles: ["DOCTOR"] }));
    await expect(fetchStaffAccount()).resolves.toEqual({
      username: "doctor", roles: ["DOCTOR"],
    });
    expect(fetch).toHaveBeenCalledExactlyOnceWith(
      "/api/staff/auth/me",
      expect.objectContaining({
        credentials: "same-origin", cache: "no-store",
        headers: expect.objectContaining({ Accept: "application/json" }),
      }),
    );
  });

  it("reports unauthorized access without retrying", async () => {
    fetch.mockResolvedValue({ ok: false, status: 401 });
    await expect(fetchStaffAccount()).rejects.toMatchObject({
      name: "StaffApiError", status: 401,
    });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("reads preliminary access without writing credentials", async () => {
    fetch.mockResolvedValue(ok({ authorized: false }));
    await expect(fetchStaffAccessStatus()).resolves.toEqual({ authorized: false });
    expect(fetch.mock.calls[0][0]).toBe("/api/staff/auth/access");
    expect(fetch.mock.calls[0][1].method).toBeUndefined();
  });

  it("gets CSRF before preliminary password verification", async () => {
    fetch
      .mockResolvedValueOnce(ok(csrf))
      .mockResolvedValueOnce(ok(null, 204));
    await expect(verifyStaffAccess("dummy-password")).resolves.toBeUndefined();
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls[0][0]).toBe("/api/staff/auth/csrf");
    expect(fetch.mock.calls[1][0]).toBe("/api/staff/auth/access");
    expect(fetch.mock.calls[1][1].headers["X-CSRF-TOKEN"]).toBe(csrf.token);
    expect(fetch.mock.calls[1][1].body.toString()).toContain(
      "password=dummy-password",
    );
    expect(fetch.mock.calls[1][1].credentials).toBe("same-origin");
  });

  it("never sends preliminary password when CSRF retrieval fails", async () => {
    fetch.mockResolvedValue(ok({}, 200));
    await expect(verifyStaffAccess("dummy-password"))
      .rejects.toThrow("Unable to obtain a security token.");
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("maps incorrect preliminary password to a safe error", async () => {
    fetch
      .mockResolvedValueOnce(ok(csrf))
      .mockResolvedValueOnce({ ok: false, status: 401 });
    await expect(verifyStaffAccess("wrong")).rejects.toMatchObject({
      status: 401, message: "Incorrect access password.",
    });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("maps rate limiting for preliminary access to HTTP 429", async () => {
    fetch
      .mockResolvedValueOnce(ok(csrf))
      .mockResolvedValueOnce({ ok: false, status: 429 });
    await expect(verifyStaffAccess("wrong")).rejects.toMatchObject({
      status: 429, message: "Too many access attempts. Please try again later.",
    });
  });

  it("uses CSRF for role login then obtains account", async () => {
    fetch
      .mockResolvedValueOnce(ok(csrf))
      .mockResolvedValueOnce(ok(null, 204))
      .mockResolvedValueOnce(ok({ username: "reception", roles: ["RECEPTION"] }));
    await expect(loginStaff("reception", "dummy-secret"))
      .resolves.toEqual({ username: "reception", roles: ["RECEPTION"] });
    expect(fetch.mock.calls.map(([path]) => path)).toEqual([
      "/api/staff/auth/csrf", "/api/staff/auth/login", "/api/staff/auth/me",
    ]);
    expect(fetch.mock.calls[1][1].body.toString()).toContain(
      "username=reception",
    );
    expect(fetch.mock.calls[1][1].body.toString()).toContain(
      "password=dummy-secret",
    );
    expect(fetch.mock.calls[1][1].headers["X-CSRF-TOKEN"]).toBe("test-token");
  });

  it("handles bad login password without reporting user as signed in", async () => {
    fetch
      .mockResolvedValueOnce(ok(csrf))
      .mockResolvedValueOnce({ ok: false, status: 401 });
    await expect(loginStaff("doctor", "wrong")).rejects.toMatchObject({
      status: 401, message: "Invalid username or password.",
    });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("retrieves staff appointment filters without displaying sensitive query data", async () => {
    fetch.mockResolvedValue(ok([]));
    await expect(fetchStaffAppointments({
      date: "2027-01-15", doctorId: "DOC002", status: "CANCELLED",
    })).resolves.toEqual([]);
    expect(fetch.mock.calls[0][0]).toBe(
      "/api/staff/appointments?date=2027-01-15&doctorId=DOC002&status=CANCELLED",
    );
  });

  it("retrieves availability date range", async () => {
    fetch.mockResolvedValue(ok([]));
    await fetchStaffAvailability({
      startDate: "2027-01-15", endDate: "2027-01-18",
    });
    expect(fetch.mock.calls[0][0]).toBe(
      "/api/staff/availability?startDate=2027-01-15&endDate=2027-01-18",
    );
  });

  it("requires CSRF for availability creation", async () => {
    const block = {
      doctorId: null,
      startTime: "2027-01-17T11:00:00+05:30",
      endTime: "2027-01-17T13:00:00+05:30",
      reason: "Dummy hospital closure",
    };
    fetch
      .mockResolvedValueOnce(ok(csrf))
      .mockResolvedValueOnce(ok({ id: "dummy-id" }));
    await expect(createAvailabilityBlock(block))
      .resolves.toEqual({ id: "dummy-id" });
    expect(fetch.mock.calls[1][0]).toBe("/api/staff/availability");
    expect(fetch.mock.calls[1][1].headers["X-CSRF-TOKEN"]).toBe("test-token");
    expect(fetch.mock.calls[1][1].body).toBe(JSON.stringify(block));
  });

  it("requires CSRF for removal and encodes block ID", async () => {
    fetch
      .mockResolvedValueOnce(ok(csrf))
      .mockResolvedValueOnce(ok(null, 204));
    await expect(removeAvailabilityBlock("dummy-id"))
      .resolves.toBeNull();
    expect(fetch.mock.calls[1][0]).toBe("/api/staff/availability/dummy-id");
    expect(fetch.mock.calls[1][1].method).toBe("DELETE");
    expect(fetch.mock.calls[1][1].headers["X-CSRF-TOKEN"]).toBe("test-token");
  });

  it("does not retry a rejected doctor-only operation", async () => {
    fetch
      .mockResolvedValueOnce(ok(csrf))
      .mockResolvedValueOnce({ ok: false, status: 403 })
      .mockResolvedValueOnce(ok({ username: "reception", roles: ["RECEPTION"] }));
    await expect(removeAvailabilityBlock("dummy-id"))
      .rejects.toMatchObject({ status: 403 });
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it("consolidates concurrent logout requests into one secured POST", async () => {
    let complete;
    const pending = new Promise((resolve) => { complete = resolve; });
    fetch.mockResolvedValueOnce(ok(csrf)).mockImplementationOnce(() => pending);
    const first = logoutStaff();
    const second = logoutStaff();
    // logoutStaff returns shared promise until settlement.
    expect(first).toBe(second);
    await Promise.resolve();
    complete(ok(null, 204));
    await Promise.all([first, second]);
    expect(fetch.mock.calls.filter(([url]) => url === "/api/staff/auth/logout"))
      .toHaveLength(1);
  });

  it("emits staff activity event on successful account request", async () => {
    const listener = vi.fn();
    window.addEventListener(STAFF_SESSION_ACTIVITY_EVENT, listener);
    try {
      fetch.mockResolvedValue(ok({ username: "doctor", roles: ["DOCTOR"] }));
      await fetchStaffAccount();
      expect(listener).toHaveBeenCalledTimes(1);
    } finally {
      window.removeEventListener(STAFF_SESSION_ACTIVITY_EVENT, listener);
    }
  });
});
