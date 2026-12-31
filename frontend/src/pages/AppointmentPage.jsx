import { useLanguage } from "../i18n/useLanguage";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./AppointmentPage.css";
import AppointmentForm from "../components/AppointmentForm";

import { fetchAppointmentSettings } from "../api/appointmentSettingsApi";

export default function AppointmentPage() {
  const { t } = useLanguage();
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadSettings() {
      try {
        const response = await fetchAppointmentSettings(controller.signal);

        if (!controller.signal.aborted) {
          setSettings(response);
        }
      } catch {
        if (!controller.signal.aborted) {
          setError(
            "Appointment booking is temporarily unavailable. Please try again.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadSettings();

    return () => {
      controller.abort();
    };
  }, [retryCount]);

  function handleRetry() {
    setSettings(null);
    setError("");
    setLoading(true);

    setRetryCount((previous) => previous + 1);
  }

  return (
    <section className="appointment-section container">
      <div className="appointment-card">
        <h1>{t("Book an Appointment")}</h1>

        <p>
          {t("Enter your details and preferred appointment date and time to submit an appointment request.")}
        </p>
        <div className="manage-appointment-prompt">
          <p>{t("Already submitted an appointment request?")}</p>

          <Link to="/appointment/manage" className="manage-appointment-button">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h7.5" />
              <path d="M16 2v4M8 2v4M3 10h18" />
              <circle cx="18" cy="18" r="4" />
              <path d="M18 16v2l1 1" />
            </svg>
            {t("Manage Appointment")}
          </Link>
        </div>
        {loading && (
          <div className="settings-loading" role="status">
            {t("Loading appointment settings...")}
          </div>
        )}

        {!loading && error && (
          <div className="settings-error" role="alert">
            <p>{t(error)}</p>

            <button
              type="button"
              className="primary-button"
              onClick={handleRetry}
            >
              {t("Try Again")}
            </button>
          </div>
        )}

        {!loading && !error && settings && (
          <AppointmentForm settings={settings} />
        )}
      </div>
    </section>
  );
}
