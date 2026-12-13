import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import "./AppointmentPage.css";
import "./ManageAppointmentPage.css";

import AppointmentRescheduleForm from "../components/AppointmentRescheduleForm";

import { fetchAppointmentSettings } from "../api/appointmentSettingsApi";

import {
  isValidAppointmentId,
  lookupAppointment,
  cancelAppointment,
  rescheduleAppointment,
} from "../api/appointmentManagementApi";

function formatDate(value) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(value));
}

function formatTime(value) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(value));
}

export default function ManageAppointmentPage() {
  const [appointmentId, setAppointmentId] = useState("");
  const [appointment, setAppointment] = useState(null);
  const [settings, setSettings] = useState(null);

  const [busy, setBusy] = useState(false);
  const [action, setAction] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [showReschedule, setShowReschedule] = useState(false);

  const [currentTime, setCurrentTime] = useState(() => Date.now());

  const operationLock = useRef(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    function handleBeforeUnload(event) {
      if (operationLock.current) {
        event.preventDefault();
        event.returnValue = "";
      }
    }

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, []);

  const canModify =
    appointment?.status === "Requested" &&
    appointment.canModify &&
    currentTime <= Date.parse(appointment.modificationDeadline);

  async function runOperation(operation, callback) {
    if (operationLock.current) {
      return;
    }

    operationLock.current = true;

    setBusy(true);
    setAction(operation);
    setError("");
    setMessage("");

    try {
      await callback();
    } finally {
      operationLock.current = false;
      setBusy(false);
      setAction("");
    }
  }

  function handleIdChange(event) {
    setAppointmentId(event.target.value);
    setAppointment(null);
    setShowReschedule(false);
    setError("");
    setMessage("");
  }

  async function handleLookup(event) {
    event.preventDefault();

    const id = appointmentId.trim();

    if (!isValidAppointmentId(id)) {
      setError("Please enter a valid Appointment ID.");
      setAppointment(null);
      return;
    }

    await runOperation("lookup", async () => {
      setAppointment(null);
      setShowReschedule(false);

      try {
        const result = await lookupAppointment(id);
        setAppointment(result);
      } catch (requestError) {
        setError(
          requestError.status === 404
            ? "No appointment request was found for this Appointment ID."
            : "Unable to retrieve appointment details. Please try again.",
        );
      }
    });
  }

  async function handleCancel() {
    if (!canModify || operationLock.current) {
      return;
    }

    if (
      !window.confirm(
        "Are you sure you want to cancel this appointment request? This action cannot be undone.",
      )
    ) {
      return;
    }

    await runOperation("cancel", async () => {
      try {
        const result = await cancelAppointment(appointment.appointmentId);

        setAppointment(result);
        setShowReschedule(false);
        setMessage("Your appointment request has been cancelled.");
      } catch (requestError) {
        setAppointment(null);
        setShowReschedule(false);

        setError(
          requestError.status === 409
            ? `${requestError.message} Please look up your appointment again.`
            : "Unable to verify the cancellation result. Please look up your appointment again before taking further action.",
        );
      }
    });
  }

  async function handleOpenReschedule() {
    if (!canModify || operationLock.current) {
      return;
    }

    await runOperation("settings", async () => {
      try {
        const result = await fetchAppointmentSettings(
          AbortSignal.timeout(15000),
        );

        setSettings(result);
        setShowReschedule(true);
      } catch {
        setError(
          "Unable to load appointment scheduling settings. Please try again.",
        );
      }
    });
  }

  async function handleReschedule(appointmentTime) {
    if (!canModify || operationLock.current) {
      return;
    }

    await runOperation("reschedule", async () => {
      try {
        const result = await rescheduleAppointment(
          appointment.appointmentId,
          appointmentTime,
        );

        setAppointment(result);
        setShowReschedule(false);
        setMessage("Your appointment request has been rescheduled.");
      } catch (requestError) {
        if (requestError.code === "SLOT_UNAVAILABLE") {
          setShowReschedule(false);
          setError(
            "The selected slot is no longer available. Please open rescheduling again and select another time.",
          );
          return;
        }

        setAppointment(null);
        setShowReschedule(false);

        setError(
          requestError.status === 409 || requestError.status === 400
            ? `${requestError.message} Please look up your appointment again.`
            : "Unable to verify the rescheduling result. Please look up your appointment again before taking further action.",
        );
      }
    });
  }

  return (
    <section className="appointment-section container">
      <div className="appointment-card manage-appointment-card">
        <h1>Manage Appointment</h1>

        <p>
          Enter your Appointment ID to view, reschedule or cancel your
          appointment request.
        </p>

        <form
          className="management-lookup-form"
          onSubmit={handleLookup}
          autoComplete="off"
          aria-busy={busy}
        >
          <div className="form-field">
            <label htmlFor="manage-appointment-id">Appointment ID</label>

            <input
              id="manage-appointment-id"
              type="text"
              placeholder="Enter your Appointment ID"
              value={appointmentId}
              onChange={handleIdChange}
              maxLength={64}
              disabled={busy}
              spellCheck={false}
              autoComplete="off"
              required
            />
          </div>

          <button type="submit" className="primary-button" disabled={busy}>
            {action === "lookup"
              ? "Finding Appointment..."
              : "Find Appointment"}
          </button>
        </form>

        <p className="management-note">
          Keep your Appointment ID confidential. Anyone with this ID can access
          and manage your appointment request.
        </p>

        {error && (
          <div className="validation-error" role="alert">
            {error}
          </div>
        )}

        {message && (
          <div className="validation-success" role="status">
            {message}
          </div>
        )}

        {appointment && (
          <div className="management-details">
            <div className="management-details-heading">
              <h2>Appointment details</h2>

              <span
                className={`management-status ${
                  appointment.status === "Cancelled" ? "cancelled" : "requested"
                }`}
              >
                {appointment.status}
              </span>
            </div>

            <dl className="management-details-grid">
              <div>
                <dt>Patient name</dt>
                <dd>{appointment.patientName}</dd>
              </div>

              <div>
                <dt>Doctor</dt>
                <dd>{appointment.doctorName}</dd>
              </div>

              <div className="management-full-width">
                <dt>Specialization</dt>
                <dd>{appointment.specialization}</dd>
              </div>

              <div>
                <dt>Appointment date</dt>
                <dd>{formatDate(appointment.appointmentTime)}</dd>
              </div>

              <div>
                <dt>Requested time</dt>
                <dd>{formatTime(appointment.appointmentTime)} IST</dd>
              </div>

              <div className="management-full-width">
                <dt>Hospital branch</dt>
                <dd>Lanka, Varanasi</dd>
              </div>
            </dl>

            {appointment.status === "Cancelled" ? (
              <p className="management-note">
                This appointment request has been cancelled. It cannot be
                modified.
              </p>
            ) : canModify ? (
              <p className="management-note">
                Changes are permitted until{" "}
                {formatDate(appointment.modificationDeadline)} at{" "}
                {formatTime(appointment.modificationDeadline)} IST.
              </p>
            ) : (
              <p className="management-note">
                The deadline for cancelling or rescheduling this appointment has
                passed.
              </p>
            )}

            {canModify && !showReschedule && (
              <div className="management-actions">
                <button
                  type="button"
                  className="primary-button"
                  disabled={busy}
                  onClick={handleOpenReschedule}
                >
                  {action === "settings"
                    ? "Loading Available Dates..."
                    : "Reschedule Appointment"}
                </button>

                <button
                  type="button"
                  className="management-danger-button"
                  disabled={busy}
                  onClick={handleCancel}
                >
                  {action === "cancel" ? "Cancelling..." : "Cancel Appointment"}
                </button>
              </div>
            )}

            {canModify && showReschedule && settings && (
              <AppointmentRescheduleForm
                appointment={appointment}
                settings={settings}
                busy={busy}
                onReschedule={handleReschedule}
                onClose={() => setShowReschedule(false)}
              />
            )}
          </div>
        )}

        <Link to="/appointment" className="management-back-link">
          Back to Appointment Booking
        </Link>
      </div>
    </section>
  );
}
