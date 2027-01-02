import { formatReference, normalizeReference } from "../utils/appointmentReference";
import { useLanguage } from "../i18n/useLanguage";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import "./AppointmentPage.css";
import "./ManageAppointmentPage.css";

import AppointmentRescheduleForm from "../components/AppointmentRescheduleForm";

import { fetchAppointmentSettings } from "../api/appointmentSettingsApi";

import {
  lookupAppointment,
  cancelAppointment,
  rescheduleAppointment,
} from "../api/appointmentManagementApi";

function formatDate(value, language) {
  return new Intl.DateTimeFormat(language === "hi" ? "hi-IN" : "en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(value));
}

function formatTime(value, language) {
  return new Intl.DateTimeFormat(language === "hi" ? "hi-IN" : "en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    minute: "2-digit",
    hour12: language !== "hi",
  }).format(new Date(value));
}

export default function ManageAppointmentPage() {
  const { language, t } = useLanguage();
  const [appointmentReference, setAppointmentReference] = useState("");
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

  function handleReferenceChange(event) {
    const input = event.target.value.trim();
    const tooLong = input.length > 9;
    setAppointmentReference(tooLong ? "" : input);
    setAppointment(null);
    setShowReschedule(false);
    setError(tooLong ? "Enter an 8-character reference, with or without the hyphen." : "");
    setMessage("");
  }

  async function handleLookup(event) {
    event.preventDefault();

    const reference = normalizeReference(appointmentReference);

    if (!reference) {
      setError("Enter an 8-character reference, with or without the hyphen.");
      setAppointment(null);
      return;
    }

    await runOperation("lookup", async () => {
      setAppointment(null);
      setShowReschedule(false);

      try {
        setAppointmentReference(formatReference(reference));
        const result = await lookupAppointment(reference);
        setAppointment(result);
      } catch (requestError) {
        setError(
          requestError.status === 404
            ? "No appointment request was found for this reference."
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
        t("Are you sure you want to cancel this appointment request? This action cannot be undone."),
      )
    ) {
      return;
    }

    await runOperation("cancel", async () => {
      try {
        const result = await cancelAppointment(appointment.appointmentReference);

        setAppointment(result);
        setShowReschedule(false);
        setMessage("Your appointment request has been cancelled.");
      } catch (requestError) {
        setAppointment(null);
        setShowReschedule(false);

        setError(
          requestError.status === 409
            ? { reason: requestError.message }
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
          appointment.appointmentReference,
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
            ? { reason: requestError.message }
            : "Unable to verify the rescheduling result. Please look up your appointment again before taking further action.",
        );
      }
    });
  }

  return (
    <section className="appointment-section container">
      <div className="appointment-card manage-appointment-card">
        <h1>{t("Manage Appointment")}</h1>

        <p>
          {t("Enter your appointment reference to view, reschedule or cancel your request.")}
        </p>

        <form
          className="management-lookup-form"
          onSubmit={handleLookup}
          noValidate
          autoComplete="off"
          aria-busy={busy}
        >
          <div className="form-field">
            <label htmlFor="manage-appointment-reference">{t("Appointment reference")}</label>

            <input
              id="manage-appointment-reference"
              type="text"
              placeholder={t("Example · K7M4-X9P2")}
              value={appointmentReference}
              onChange={handleReferenceChange}
              dir="ltr"
              autoCapitalize="characters"
              autoCorrect="off"
              disabled={busy}
              spellCheck={false}
              autoComplete="off"
              required
            />
          </div>

          <button type="submit" className="primary-button" disabled={busy}>
            {action === "lookup"
              ? t("Finding Appointment...")
              : t("Find Appointment")}
          </button>
        </form>

        <p className="management-note">
          {t("Keep your reference private. Anyone with it can view or change your appointment request.")}
        </p>

        {error && (
          <div className="validation-error" role="alert">
            {typeof error === "string" ? t(error) : (
              <>{t(error.reason)} {t("Please look up your appointment again.")}</>
            )}
          </div>
        )}

        {message && (
          <div className="validation-success" role="status">
            {t(message)}
          </div>
        )}

        {appointment && (
          <div className="management-details">
            <div className="management-details-heading">
              <h2>{t("Appointment details")}</h2>

              <span
                className={`management-status ${
                  appointment.status === "Cancelled" ? "cancelled" : "requested"
                }`}
              >
                {t(appointment.status)}
              </span>
            </div>

            <dl className="management-details-grid">
              <div>
                <dt>{t("Patient name")}</dt>
                <dd>{appointment.patientName}</dd>
              </div>

              <div>
                <dt>{t("Doctor")}</dt>
                <dd>{t(appointment.doctorName)}</dd>
              </div>

              <div className="management-full-width">
                <dt>{t("Specialization")}</dt>
                <dd>{t(appointment.specialization)}</dd>
              </div>

              <div>
                <dt>{t("Appointment date")}</dt>
                <dd>{formatDate(appointment.appointmentTime, language)}</dd>
              </div>

              <div>
                <dt>{t("Requested time")}</dt>
                <dd>{formatTime(appointment.appointmentTime, language)} {t("IST")}</dd>
              </div>

              <div className="management-full-width">
                <dt>{t("Hospital branch")}</dt>
                <dd>{t("Lanka, Varanasi")}</dd>
              </div>
            </dl>

            {appointment.status === "Cancelled" ? (
              <p className="management-note">
                {t("This appointment request has been cancelled. It cannot be modified.")}
              </p>
            ) : canModify ? (
              <p className="management-note">
                {t("Changes are permitted until {date} at {time} IST.", {
                  date: formatDate(appointment.modificationDeadline, language),
                  time: formatTime(appointment.modificationDeadline, language),
                })}
              </p>
            ) : (
              <p className="management-note">
                {t("The deadline for cancelling or rescheduling this appointment has passed.")}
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
                    ? t("Loading Available Dates...")
                    : t("Reschedule Appointment")}
                </button>

                <button
                  type="button"
                  className="management-danger-button"
                  disabled={busy}
                  onClick={handleCancel}
                >
                  {action === "cancel" ? t("Cancelling...") : t("Cancel Appointment")}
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
          {t("Back to Appointment Booking")}
        </Link>
      </div>
    </section>
  );
}
