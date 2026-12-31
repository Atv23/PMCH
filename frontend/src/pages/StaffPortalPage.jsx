import { useLanguage } from "../i18n/useLanguage";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  STAFF_SESSION_ACTIVITY_EVENT,
  StaffApiError,
  fetchStaffAccount,
  loginStaff,
  logoutStaff,
  fetchStaffAccessStatus,
} from "../api/staffApi";

import StaffDashboard from "../components/StaffDashboard";
import StaffAccessModal from "../components/StaffAccessModal";
import "./StaffPortalPage.css";

export default function StaffPortalPage() {
  const { t } = useLanguage();
  const [accessAuthorized, setAccessAuthorized] = useState(false);
  const navigate = useNavigate();
  const [account, setAccount] = useState(null);
  const [username, setUsername] = useState("doctor");
  const [password, setPassword] = useState("");
  const [checkingSession, setCheckingSession] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sessionCheckFailed, setSessionCheckFailed] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const handleSessionExpired = useCallback(() => {
    setAccount(null);
    setAccessAuthorized(false);
    setPassword("");
    setError("Your staff session has expired. Please sign in again.");
  }, []);
  useEffect(() => {
    if (!account) {
      return;
    }

    const inactivityLimit = 30 * 60 * 1000;

    let lastActivity = Date.now();
    let timeoutId;

    function checkInactivity() {
      const remainingTime = inactivityLimit - (Date.now() - lastActivity);

      window.clearTimeout(timeoutId);

      if (remainingTime <= 0) {
        handleSessionExpired();
        return;
      }

      timeoutId = window.setTimeout(checkInactivity, remainingTime);
    }

    function recordActivity() {
      lastActivity = Date.now();
      checkInactivity();
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        checkInactivity();
      }
    }

    window.addEventListener(STAFF_SESSION_ACTIVITY_EVENT, recordActivity);

    document.addEventListener("visibilitychange", handleVisibilityChange);

    checkInactivity();

    return () => {
      window.clearTimeout(timeoutId);

      window.removeEventListener(STAFF_SESSION_ACTIVITY_EVENT, recordActivity);

      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [account, handleSessionExpired]);

  useEffect(() => {
    const controller = new AbortController();

    async function checkSession() {
      try {
        const staffAccount = await fetchStaffAccount(controller.signal);

        if (!controller.signal.aborted) {
          setAccount(staffAccount);
          setAccessAuthorized(false);
        }
      } catch (requestError) {
        if (controller.signal.aborted) {
          return;
        }

        if (
          requestError instanceof StaffApiError &&
          requestError.status === 401
        ) {
          setAccount(null);

          try {
            const accessStatus = await fetchStaffAccessStatus(
              controller.signal,
            );

            if (!controller.signal.aborted) {
              setAccessAuthorized(accessStatus.authorized === true);
            }
          } catch {
            if (!controller.signal.aborted) {
              setSessionCheckFailed(true);
              setError("Unable to verify staff access. Please try again.");
            }
          }
        } else {
          setSessionCheckFailed(true);
          setError("Unable to verify your staff session. Please try again.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setCheckingSession(false);
        }
      }
    }

    checkSession();

    return () => controller.abort();
  }, [retryCount]);

  function handleRetry() {
    setError("");
    setSessionCheckFailed(false);
    setCheckingSession(true);
    setRetryCount((previous) => previous + 1);
  }

  async function handleLogin(event) {
    event.preventDefault();

    if (busy || !accessAuthorized) {
      return;
    }

    setBusy(true);
    setError("");

    try {
      const staffAccount = await loginStaff(username, password);

      setAccount(staffAccount);
      setAccessAuthorized(false);
    } catch (requestError) {
      if (
        requestError instanceof StaffApiError &&
        requestError.status === 403
      ) {
        try {
          const accessStatus = await fetchStaffAccessStatus();

          if (!accessStatus.authorized) {
            setAccessAuthorized(false);
            setError("");
            return;
          }
        } catch {
          setAccessAuthorized(false);
          setSessionCheckFailed(true);
          setError("Unable to verify staff access. Please try again.");
          return;
        }
      }

      setError(
        requestError instanceof StaffApiError
          ? requestError.message
          : "Unable to sign in. Please try again.",
      );
    } finally {
      setPassword("");
      setBusy(false);
    }
  }

  async function handleLogout() {
    if (busy) {
      return;
    }

    setBusy(true);
    setError("");

    try {
      await logoutStaff();

      setAccount(null);
      setAccessAuthorized(false);
      setPassword("");

      navigate("/", { replace: true });
    } catch (requestError) {
      if (
        requestError instanceof StaffApiError &&
        requestError.status === 401
      ) {
        setAccount(null);
        setAccessAuthorized(false);
        setPassword("");

        navigate("/", { replace: true });
        return;
      }

      setError("Unable to sign out. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (checkingSession) {
    return (
      <section className="container staff-section">
        <div className="staff-card staff-login-card">
          <p role="status">{t("Checking staff session...")}</p>
        </div>
      </section>
    );
  }

  if (sessionCheckFailed) {
    return (
      <section className="container staff-section">
        <div className="staff-card staff-login-card">
          <h1>{t("Staff Portal")}</h1>

          <p className="staff-error" role="alert">
            {t(error)}
          </p>

          <button
            type="button"
            className="primary-button"
            onClick={handleRetry}
          >
            {t("Try again")}
          </button>
        </div>
      </section>
    );
  }

  if (account) {
    const isDoctor = account.roles.includes("DOCTOR");

    return (
      <section className="container staff-section">
        <div className="staff-dashboard-heading">
          <div>
            <h1>{t("Staff Dashboard")}</h1>
            <p>{t("Signed in as")} {isDoctor ? t("Doctor") : t("Reception")}</p>
          </div>

          <button
            type="button"
            className="staff-secondary-button"
            onClick={handleLogout}
            disabled={busy}
          >
            {busy ? t("Signing out...") : t("Logout")}
          </button>
        </div>

        {error && (
          <p className="staff-error" role="alert">
            {t(error)}
          </p>
        )}

        <StaffDashboard
          account={account}
          onSessionExpired={handleSessionExpired}
        />
      </section>
    );
  }
  if (!accessAuthorized) {
    return (
      <section className="staff-section">
        <StaffAccessModal
          onAuthorized={() => {
            setAccessAuthorized(true);
            setError("");
          }}
          onCancel={() => {
            navigate("/", { replace: true });
          }}
        />
      </section>
    );
  }
  return (
    <section className="container staff-section">
      <div className="staff-card staff-login-card">
        <h1>{t("Staff Login")}</h1>

        <p>{t("Sign in to access the hospital staff portal.")}</p>

        <form className="staff-login-form" onSubmit={handleLogin}>
          <div className="staff-field">
            <label htmlFor="staff-username">{t("Staff account")}</label>

            <select
              id="staff-username"
              name="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoComplete="username"
              disabled={busy}
              required
            >
              <option value="doctor">{t("Doctor")}</option>
              <option value="reception">{t("Reception")}</option>
            </select>
          </div>

          <div className="staff-field">
            <label htmlFor="staff-password">{t("Password")}</label>

            <input
              id="staff-password"
              name="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              placeholder={t("Enter your password")}
              disabled={busy}
              required
            />
          </div>

          {error && (
            <p className="staff-error" role="alert">
              {t(error)}
            </p>
          )}

          <button type="submit" className="primary-button" disabled={busy}>
            {busy ? t("Signing in...") : t("Sign in")}
          </button>
        </form>

        <p className="staff-access-note">{t("Authorized hospital staff only.")}</p>

        <Link to="/" className="staff-return-link">
          {t("Return to hospital website")}
        </Link>
      </div>
    </section>
  );
}
