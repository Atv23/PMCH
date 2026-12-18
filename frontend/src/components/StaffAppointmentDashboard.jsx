import { useEffect, useState } from "react";

import {
  StaffApiError,
  fetchStaffAppointments,
} from "../api/staffApi";

export default function StaffAppointmentDashboard({
  settings,
  onSessionExpired,
}) {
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
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: settings.timezone,
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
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
          <span>Appointments requested</span>
          <strong>{loading || error ? "—" : requestedCount}</strong>
        </div>

        <div className="staff-summary-card staff-summary-affected">
          <span>Affected appointments</span>
          <strong>{loading || error ? "—" : affectedCount}</strong>
        </div>

        <div className="staff-summary-card">
          <span>Cancelled appointments</span>
          <strong>{loading || error ? "—" : cancelledCount}</strong>
        </div>
      </div>

      <div className="staff-card">
        <h2>Appointment Requests</h2>

        <div className="staff-filter-grid">
          <div className="staff-field">
            <label htmlFor="staff-appointment-date">
              Appointment date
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
            <label htmlFor="staff-doctor-filter">Doctor</label>

            <select
              id="staff-doctor-filter"
              value={doctorId}
              onChange={(event) => setDoctorId(event.target.value)}
            >
              <option value="ALL">All doctors</option>

              {settings.doctors.map((doctor) => (
                <option key={doctor.id} value={doctor.id}>
                  {doctor.name}
                </option>
              ))}
            </select>
          </div>

          <div className="staff-field">
            <label htmlFor="staff-status-filter">Status</label>

            <select
              id="staff-status-filter"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="ALL">All statuses</option>
              <option value="REQUESTED">Requested</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>

          <button
            type="button"
            className="staff-secondary-button"
            onClick={handleRefresh}
            disabled={loading}
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>

        {loading && (
          <p className="staff-loading" role="status">
            Loading appointment requests...
          </p>
        )}

        {!loading && error && (
          <p className="staff-error" role="alert">
            {error}
          </p>
        )}

        {!loading && !error && (
          <>
            <p className="staff-result-count">
              Showing {filteredAppointments.length} of{" "}
              {appointments.length} appointments
            </p>

            <div className="staff-table-wrapper">
              <table className="staff-appointment-table">
                <thead>
                  <tr>
                    <th scope="col">Time</th>
                    <th scope="col">Patient / ID</th>
                    <th scope="col">Doctor</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredAppointments.map((appointment) => (
                    <tr
                      key={appointment.appointmentId}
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
                      </td>

                      <td>{appointment.doctorName}</td>

                      <td>
                        <span
                          className={`staff-status ${
                            appointment.status === "CANCELLED"
                              ? "staff-status-cancelled"
                              : "staff-status-requested"
                          }`}
                        >
                          {appointment.status === "CANCELLED"
                            ? "Cancelled"
                            : "Requested"}
                        </span>

                        {appointment.affectedByUnavailability && (
                          <span className="staff-affected-label">
                            Doctor unavailable
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}

                  {filteredAppointments.length === 0 && (
                    <tr>
                      <td colSpan={4} className="staff-empty-state">
                        No appointments for this selection.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        <p className="staff-dashboard-note">
          All times are displayed in {settings.timezone}.
          Appointment requests are not confirmed appointments.
        </p>
      </div>
    </div>
  );
}