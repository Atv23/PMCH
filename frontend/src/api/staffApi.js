const STAFF_API = "/api/staff";

export const STAFF_SESSION_ACTIVITY_EVENT = "pmch:staff-session-activity";

export class StaffApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "StaffApiError";
    this.status = status;
  }
}

async function staffRequest(path, options = {}) {
  const response = await fetch(`${STAFF_API}${path}`, {
    ...options,
    credentials: "same-origin",
    cache: "no-store",
    headers: {
      Accept: "application/json",
      ...options.headers,
    },
  });

  if (!response.ok) {
    const messages = {
      400: "Invalid request. Please check the supplied details.",
      401: "Staff authentication required.",
      403: "Access denied or security token expired.",
      404: "The requested record was not found.",
      409: "The request conflicts with the current state.",
      429: "Too many login attempts. Please try again later.",
    };

    throw new StaffApiError(
      messages[response.status] ||
        "The request could not be completed. Please try again.",
      response.status,
    );
  }
  window.dispatchEvent(new Event(STAFF_SESSION_ACTIVITY_EVENT));
  if (response.status === 204) {
    return null;
  }

  return response.json();
}

async function fetchCsrfToken(signal) {
  const csrf = await staffRequest("/auth/csrf", { signal });

  if (!csrf?.headerName || !csrf?.token) {
    throw new Error("Unable to obtain a security token.");
  }

  return csrf;
}

async function staffWriteRequest(path, options = {}) {
  try {
    const csrf = await fetchCsrfToken(options.signal);

    return await staffRequest(path, {
      ...options,
      headers: {
        ...options.headers,
        [csrf.headerName]: csrf.token,
      },
    });
  } catch (error) {
    if (
      error instanceof StaffApiError &&
      error.status === 403 &&
      path !== "/auth/login" &&
      path !== "/auth/access"
    ) {
      try {
        await fetchStaffAccount(options.signal);
      } catch (sessionError) {
        if (
          sessionError instanceof StaffApiError &&
          sessionError.status === 401
        ) {
          throw sessionError;
        }
      }
    }

    throw error;
  }
}

function buildQuery(parameters) {
  const query = new URLSearchParams();

  for (const [key, value] of Object.entries(parameters)) {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, value);
    }
  }

  const result = query.toString();

  return result ? `?${result}` : "";
}

export async function loginStaff(username, password) {
  try {
    await staffWriteRequest("/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        username,
        password,
      }),
    });
  } catch (error) {
    if (error instanceof StaffApiError && error.status === 401) {
      throw new StaffApiError("Invalid username or password.", 401);
    }
    if (error instanceof StaffApiError && error.status === 403) {
      const accessStatus = await fetchStaffAccessStatus();

      if (!accessStatus.authorized) {
        throw new StaffApiError(
          "Staff access authorization has expired. Please verify the access password again.",
          403,
        );
      }
    }

    throw error;
  }

  return fetchStaffAccount();
}

export function fetchStaffAccessStatus(signal) {
  return staffRequest("/auth/access", { signal });
}

export async function verifyStaffAccess(password) {
  try {
    await staffWriteRequest("/auth/access", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ password }),
    });
  } catch (error) {
    if (error instanceof StaffApiError) {
      if (error.status === 401) {
        throw new StaffApiError("Incorrect access password.", 401);
      }

      if (error.status === 429) {
        throw new StaffApiError(
          "Too many access attempts. Please try again later.",
          429,
        );
      }
    }

    throw error;
  }
}

export function fetchStaffAccount(signal) {
  return staffRequest("/auth/me", { signal });
}

let logoutInProgress = null;

export function logoutStaff() {
  if (!logoutInProgress) {
    logoutInProgress = staffWriteRequest("/auth/logout", {
      method: "POST",
      signal: AbortSignal.timeout(15000),
    }).finally(() => {
      logoutInProgress = null;
    });
  }

  return logoutInProgress;
}

export function fetchStaffAppointments(
  { date, doctorId, status } = {},
  signal,
) {
  const query = buildQuery({
    date,
    doctorId,
    status,
  });

  return staffRequest(`/appointments${query}`, { signal });
}

export function fetchStaffAvailability({ startDate, endDate } = {}, signal) {
  const query = buildQuery({
    startDate,
    endDate,
  });

  return staffRequest(`/availability${query}`, { signal });
}

export function createAvailabilityBlock(block) {
  return staffWriteRequest("/availability", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(block),
  });
}

export function removeAvailabilityBlock(blockId) {
  return staffWriteRequest(`/availability/${encodeURIComponent(blockId)}`, {
    method: "DELETE",
  });
}
