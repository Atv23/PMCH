import { useLanguage } from "../i18n/useLanguage";
import { useEffect, useState } from "react";

import { fetchAppointmentSettings } from "../api/appointmentSettingsApi";

import StaffAppointmentDashboard from "./StaffAppointmentDashboard";
import StaffAvailabilityDashboard from "./StaffAvailabilityDashboard";

export default function StaffDashboard({ account, onSessionExpired }) {
  const { t } = useLanguage();
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [activeTab, setActiveTab] = useState("appointments");

  const isDoctor = account.roles.includes("DOCTOR");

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
            "Unable to load hospital scheduling settings. Please try again.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadSettings();

    return () => controller.abort();
  }, [retryCount]);

  function handleRetry() {
    setSettings(null);
    setError("");
    setLoading(true);
    setRetryCount((previous) => previous + 1);
  }

  if (loading) {
    return (
      <div className="staff-card">
        <p role="status">{t("Loading hospital scheduling settings...")}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="staff-card">
        <p className="staff-error" role="alert">
          {t(error)}
        </p>

        <button
          type="button"
          className="staff-secondary-button staff-retry-button"
          onClick={handleRetry}
        >
          {t("Try again")}
        </button>
      </div>
    );
  }

  return (
    <div className="staff-dashboard">
      <p className="staff-dashboard-description">
        {isDoctor
          ? t("View appointment requests and manage doctor availability.")
          : t("View appointment requests and doctor availability.")}
      </p>

      <div className="staff-dashboard-tabs" aria-label={t("Dashboard sections")}>
        <button
          type="button"
          className={
            activeTab === "appointments"
              ? "primary-button"
              : "staff-secondary-button"
          }
          aria-pressed={activeTab === "appointments"}
          onClick={() => setActiveTab("appointments")}
        >
          {t("Appointments")}
        </button>

        <button
          type="button"
          className={
            activeTab === "availability"
              ? "primary-button"
              : "staff-secondary-button"
          }
          aria-pressed={activeTab === "availability"}
          onClick={() => setActiveTab("availability")}
        >
          {t("Availability")}
        </button>
      </div>

      {activeTab === "appointments" && (
        <StaffAppointmentDashboard
          settings={settings}
          onSessionExpired={onSessionExpired}
        />
      )}

      {activeTab === "availability" && (
        <StaffAvailabilityDashboard
          settings={settings}
          isDoctor={isDoctor}
          onSessionExpired={onSessionExpired}
        />
      )}
    </div>
  );
}
