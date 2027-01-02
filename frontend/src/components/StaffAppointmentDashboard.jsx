import { useLanguage } from "../i18n/useLanguage";
import { formatReference } from "../utils/appointmentReference";
import { useEffect, useState } from "react";

import {
  StaffApiError,
  fetchStaffAppointments,
} from "../api/staffApi";

export default function StaffAppointmentDashboard({
  settings,
  onSessionExpired,
}) {
  const { language, t } = useLanguage();
  const [date, setDate] = useState(() =>
    new Intl.DateTimeFormat("en-CA", {
      timeZone: settings.timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date()),
  );

  const [doctorId, setDoctorId] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshCount, setRefreshCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadAppointments() {
      try {
        const response = await fetchStaffAppointments(
          { date },
          controller.signal,
        );

        if (!controller.signal.aborted) {
          setAppointments(response);
        }
      } catch (requestError) {
        if (controller.signal.aborted) {
          return;
        }

        if (
          requestError instanceof StaffApiError &&
          requestError.status === 401
        ) {
          onSessionExpired();
          return;
        }

        setError("Unable to load appointments. Please try again.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadAppointments();

    return () => controller.abort();
  }, [date, refreshCount, onSessionExpired]);

  function prepareReload() {
    setAppointments([]);
    setError("");
    setLoading(true);
  }

  function handleDateChange(event) {
    const selectedDate = event.target.value;

    if (!selectedDate || selectedDate === date) {
      return;
    }

    prepareReload();
    setDate(selectedDate);
  }

  function handleRefresh() {
    prepareReload();
    setRefreshCount((previous) => previous + 1);
  }

  function formatTime(value) {
    return new Intl.DateTimeFormat(language === "hi" ? "hi-IN" : "en-IN", {
      timeZone: settings.timezone,
      hour: "numeric",
      minute: "2-digit",
      hour12: language !== "hi",
    }).format(new Date(value));
  }

  const requestedCount = appointments.filter(
    (appointment) => appointment.status === "REQUESTED",
  ).length;

  const cancelledCount = appointments.filter(
    (appointment) => appointment.status === "CANCELLED",
  ).length;

  const affectedCount = appointments.filter(
    (appointment) => appointment.affectedByUnavailability,
  ).length;

  const filteredAppointments = appointments.filter(
    (appointment) =>
      (doctorId === "ALL" || appointment.doctorId === doctorId) &&
      (status === "ALL" || appointment.status === status),
  );

  return (
    <div className="staff-appointment-dashboard">
      <div className="staff-summary-grid">
        <div className="staff-summary-card">
          <span>{t("Appointments requested")}</span>
          <strong>{loading || error ? "—" : requestedCount}</strong>
        </div>

        <div className="staff-summary-card staff-summary-affected">
          <span>{t("Affected appointments")}</span>
          <strong>{loading || error ? "—" : affectedCount}</strong>
        </div>

        <div className="staff-summary-card">
          <span>{t("Cancelled appointments")}</span>
          <strong>{loading || error ? "—" : cancelledCount}</strong>
        </div>
      </div>

      <div className="staff-card">
        <h2>{t("Appointment Requests")}</h2>

        <div className="staff-filter-grid">
          <div className="staff-field">
            <label htmlFor="staff-appointment-date">
              {t("Appointment date")}
            </label>

            <input
              id="staff-appointment-date"
              type="date"
              value={date}
              onChange={handleDateChange}
              required
            />
          </div>

          <div className="staff-field">
            <label htmlFor="staff-doctor-filter">{t("Doctor")}</label>

            <select
              id="staff-doctor-filter"
              value={doctorId}
              onChange={(event) => setDoctorId(event.target.value)}
            >
              <option value="ALL">{t("All doctors")}</option>

              {settings.doctors.map((doctor) => (
                <option key={doctor.id} value={doctor.id}>
                  {t(doctor.name)}
                </option>
              ))}
            </select>
          </div>

          <div className="staff-field">
            <label htmlFor="staff-status-filter">{t("Status")}</label>

            <select
              id="staff-status-filter"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="ALL">{t("All statuses")}</option>
              <option value="REQUESTED">{t("Requested")}</option>
              <option value="CANCELLED">{t("Cancelled")}</option>
            </select>
          </div>

          <button
            type="button"
            className="staff-secondary-button"
            onClick={handleRefresh}
            disabled={loading}
          >
            {loading ? t("Loading...") : t("Refresh")}
          </button>
        </div>

        {loading && (
          <p className="staff-loading" role="status">
            {t("Loading appointment requests...")}
          </p>
        )}

        {!loading && error && (
          <p className="staff-error" role="alert">
            {t(error)}
          </p>
        )}

        {!loading && !error && (
          <>
            <p className="staff-result-count">
              {t("Showing {shown} of {total} appointments", { shown: filteredAppointments.length, total: appointments.length })}
            </p>

            <div className="staff-table-wrapper">
              <table className="staff-appointment-table">
                <thead>
                  <tr>
                    <th scope="col">{t("Time")}</th>
                    <th scope="col">{t("Patient / ID")}</th>
                    <th scope="col">{t("Doctor")}</th>
                    <th scope="col">{t("Status")}</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredAppointments.map((appointment) => (
                    <tr
                      key={appointment.appointmentReference}
                      className={
                        appointment.affectedByUnavailability
                          ? "staff-affected-row"
                          : undefined
                      }
                    >
                      <td>
                        {formatTime(appointment.appointmentTime)}
                      </td>

                      <td>
                        <strong>
                          {appointment.firstName}{" "}
                          {appointment.lastName}
                        </strong>

                        <span className="staff-patient-id">
                          {appointment.patientId}
                        </span>
                        <span className="staff-appointment-reference">
                          {t("Appointment reference")}{" "}
                          <strong dir="ltr">{formatReference(appointment.appointmentReference)}</strong>
                        </span>
                      </td>

                      <td>{t(appointment.doctorName)}</td>

                      <td>
                        <span
                          className={`staff-status ${
                            appointment.status === "CANCELLED"
                              ? "staff-status-cancelled"
                              : "staff-status-requested"
                          }`}
                        >
                          {appointment.status === "CANCELLED"
                            ? t("Cancelled")
                            : t("Requested")}
                        </span>

                        {appointment.affectedByUnavailability && (
                          <span className="staff-affected-label">
                            {t("Doctor unavailable")}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}

                  {filteredAppointments.length === 0 && (
                    <tr>
                      <td colSpan={4} className="staff-empty-state">
                        {t("No appointments for this selection.")}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        <p className="staff-dashboard-note">
          {t("All times are displayed in {zone}.", { zone: t(settings.timezone) })}{" "}
          {t("Appointment requests are not confirmed appointments.")}
        </p>
      </div>
    </div>
  );
}
