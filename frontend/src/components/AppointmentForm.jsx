import { formatReference } from "../utils/appointmentReference";
import { useLanguage } from "../i18n/useLanguage";
import { useEffect, useRef, useState } from "react";
import "./AppointmentForm.css";
import DoctorSelect from "./DoctorSelect";

import useAppointmentAvailability from "../hooks/useAppointmentAvailability";

import {
  getTodayInHospitalTimezone,
  getMaximumBookingDate,
  generateTimeSlots,
} from "../utils/appointmentDateTime";

import { validateAppointment } from "../utils/appointmentValidation";

import { buildAppointmentPayload } from "../api/appointmentPayload";

import { submitAppointment, AppointmentApiError } from "../api/appointmentApi";

const initialForm = {
  firstName: "",
  lastName: "",
  mobileNumber: "",
  doctorId: "",
  appointmentDate: "",
  appointmentTime: "",
};

const sessions = [
  {
    id: "morning",
    label: "Morning",
    start: "00:00",
    end: "12:00",
  },
  {
    id: "afternoon",
    label: "Afternoon",
    start: "12:00",
    end: "15:00",
  },
  {
    id: "evening",
    label: "Evening",
    start: "15:00",
    end: "24:00",
  },
];

function getSessionSlots(slots, session) {
  return slots.filter(
    (slot) => slot.value >= session.start && slot.value < session.end,
  );
}

function FieldError({ name, errors }) {
  const { t } = useLanguage();
  if (!errors[name]) {
    return null;
  }

  return (
    <span id={`${name}-error`} className="field-error">
      {t(errors[name])}
    </span>
  );
}

export default function AppointmentForm({ settings }) {
  const { language, t } = useLanguage();
  const [form, setForm] = useState(initialForm);
  const [selectedSession, setSelectedSession] = useState("");
  const [errors, setErrors] = useState({});

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState("");
  const [appointmentReference, setAppointmentReference] = useState("");
  const [copyMessage, setCopyMessage] = useState("");

  const submissionLock = useRef(false);
  const submissionKey = useRef(null);

  const [hasPendingSubmission, setHasPendingSubmission] = useState(false);

  function clearSubmissionKey() {
    submissionKey.current = null;
    setHasPendingSubmission(false);
  }

  useEffect(() => {
    function handleBeforeUnload(event) {
      if (submissionLock.current || submissionKey.current) {
        event.preventDefault();
        event.returnValue = "";
      }
    }

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, []);

  const [, setRefreshCounter] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setRefreshCounter((previous) => previous + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const today = getTodayInHospitalTimezone(settings);

  const maximumBookingDate = getMaximumBookingDate(settings);

  const timeSlots = generateTimeSlots(form.appointmentDate, settings);

  const validBookingDate =
    Boolean(form.appointmentDate) &&
    form.appointmentDate >= today &&
    form.appointmentDate <= maximumBookingDate;

  const availabilityEnabled =
    Boolean(form.doctorId) && validBookingDate && timeSlots.length > 0;

  const availability = useAppointmentAvailability(
    form.doctorId,
    form.appointmentDate,
    availabilityEnabled,
  );

  const bookedSlots = new Set(availability.bookedSlots);
  const unavailableSlots = new Set(availability.unavailableSlots);

  const blockedSlots = new Set([...bookedSlots, ...unavailableSlots]);

  const availableSessions = sessions.filter(
    (session) => getSessionSlots(timeSlots, session).length > 0,
  );

  const activeSession =
    availableSessions.find((session) => session.id === selectedSession) ??
    availableSessions[0];

  const visibleSlots = activeSession
    ? getSessionSlots(timeSlots, activeSession)
    : [];

  const selectedSlot = timeSlots.find(
    (slot) => slot.value === form.appointmentTime,
  );

  const selectedTimeExpired = Boolean(form.appointmentTime) && !selectedSlot;

  const selectedTimeBlocked =
    Boolean(form.appointmentTime) && blockedSlots.has(form.appointmentTime);

  const allSlotsBlocked =
    availability.ready &&
    timeSlots.length > 0 &&
    timeSlots.every((slot) => blockedSlots.has(slot.value));

  function handleChange(event) {
    if (submissionLock.current) {
      return;
    }

    const { name, value } = event.target;

    if (form[name] === value) {
      return;
    }

    if (
      name === "appointmentTime" &&
      (!availability.ready || blockedSlots.has(value))
    ) {
      return;
    }

    if (
      submissionKey.current &&
      !window.confirm(
        t("Your previous request may already have been received. Changing your details may create another appointment request. Continue?"),
      )
    ) {
      return;
    }

    clearSubmissionKey();

    const selectionChanged = name === "appointmentDate" || name === "doctorId";

    if (selectionChanged) {
      setSelectedSession("");
      availability.refresh();
    }

    setForm((previous) => ({
      ...previous,
      [name]: value,
      ...(selectionChanged ? { appointmentTime: "" } : {}),
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: undefined,
      ...(selectionChanged ? { appointmentTime: undefined } : {}),
    }));

    setSubmissionError("");
    setAppointmentReference("");
  }

  function handleSessionChange(sessionId) {
    if (submissionLock.current || activeSession?.id === sessionId) {
      return;
    }

    if (
      submissionKey.current &&
      !window.confirm(
        t("Your previous request may already have been received. Changing your appointment time may create another request. Continue?"),
      )
    ) {
      return;
    }

    clearSubmissionKey();
    setSelectedSession(sessionId);

    setForm((previous) => ({
      ...previous,
      appointmentTime: "",
    }));

    setErrors((previous) => ({
      ...previous,
      appointmentTime: undefined,
    }));

    setSubmissionError("");
    setAppointmentReference("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (submissionLock.current || appointmentReference) {
      return;
    }

    setSubmissionError("");

    const validationErrors = submissionKey.current
      ? {}
      : validateAppointment(form, settings);

    if (
      !submissionKey.current &&
      !validationErrors.appointmentTime &&
      (!availability.ready || selectedTimeBlocked)
    ) {
      validationErrors.appointmentTime =
        "Please select a verified available appointment time.";
    }

    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    submissionLock.current = true;
    setIsSubmitting(true);

    try {
      const payload = buildAppointmentPayload(form, settings);

      if (!submissionKey.current) {
        submissionKey.current = crypto.randomUUID();
        setHasPendingSubmission(true);
      }

      const result = await submitAppointment(payload, submissionKey.current);

      clearSubmissionKey();

      setAppointmentReference(result.appointmentReference);

      setForm({ ...initialForm });
      setSelectedSession("");
      setErrors({});
      availability.refresh();
    } catch (error) {
      if (
        error instanceof AppointmentApiError &&
        error.status === 409 &&
        error.code === "SLOT_UNAVAILABLE"
      ) {
        clearSubmissionKey();

        setForm((previous) => ({
          ...previous,
          appointmentTime: "",
        }));

        setErrors({
          appointmentTime:
            "This slot is no longer available. Please select another time.",
        });

        availability.refresh();
      } else if (error instanceof AppointmentApiError && error.status === 400) {
        clearSubmissionKey();

        setSubmissionError(
          "Your appointment request was rejected. Please review your details and select a valid appointment time.",
        );

        availability.refresh();
      } else if (error instanceof AppointmentApiError && error.status === 409) {
        setSubmissionError(
          "This submission reference conflicts with an existing request. Please contact the hospital before submitting another request.",
        );
      } else {
        setSubmissionError(
          "We could not verify whether your appointment request was received. You may retry using the same details without creating a duplicate while the original request is retained.",
        );
      }
    } finally {
      submissionLock.current = false;
      setIsSubmitting(false);
    }
  }

  async function handleCopyAppointmentReference() {
    try {
      await navigator.clipboard.writeText(formatReference(appointmentReference));

      setCopyMessage("Appointment reference copied.");
    } catch {
      setCopyMessage(
        "Please select and copy your appointment reference manually.",
      );
    }
  }

  function handleNewRequest() {
    clearSubmissionKey();
    setForm({ ...initialForm });
    setSelectedSession("");
    setErrors({});
    setSubmissionError("");
    setAppointmentReference("");
    setCopyMessage("");
    availability.refresh();
  }

  function getFieldAccessibility(name) {
    return {
      "aria-invalid": Boolean(errors[name]),
      "aria-describedby": errors[name] ? `${name}-error` : undefined,
    };
  }

  if (appointmentReference) {
    return (
      <div className="submission-result">
        <div className="validation-success" role="status">
          <h2>{t("Appointment request submitted successfully")}</h2>

          <p>{t("Your appointment reference")}</p>

          <p className="appointment-reference" dir="ltr">{formatReference(appointmentReference)}</p>

          <button
            type="button"
            className="availability-refresh"
            onClick={handleCopyAppointmentReference}
          >
            {t("Copy reference")}
          </button>

          {copyMessage && (
            <p className="appointment-copy-feedback" role="status">
              {t(copyMessage)}
            </p>
          )}

          <ul className="appointment-success-instructions">
            <li>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M6 4h12v17l-6-4-6 4z" />
              </svg>

              <div>
                <strong>{t("Save your appointment reference")}</strong>
                <span>
                  {t("You will need it to view, reschedule or cancel your appointment request.")}
                </span>
              </div>
            </li>

            <li>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z" />
                <path d="m9 12 2 2 4-4" />
              </svg>

              <div>
                <strong>{t("Keep your reference private")}</strong>
                <span>{t("Do not share your appointment reference publicly.")}</span>
              </div>
            </li>

            <li>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="M12 11v5M12 7h.01" />
              </svg>

              <div>
                <strong>{t("Request received")}</strong>
                <span>{t("This does not confirm your appointment.")}</span>
              </div>
            </li>
          </ul>
        </div>

        <button
          type="button"
          className="primary-button submit-button"
          onClick={handleNewRequest}
        >
          {t("Submit Another Appointment Request")}
        </button>
      </div>
    );
  }

  return (
    <form
      className="appointment-form"
      onSubmit={handleSubmit}
      autoComplete="off"
      noValidate
      aria-busy={isSubmitting}
    >
      <fieldset className="form-section" disabled={isSubmitting}>
        <legend>{t("Patient details")}</legend>

        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="firstName">{t("First name *")}</label>

            <input
              id="firstName"
              name="firstName"
              type="text"
              placeholder={t("Enter first name")}
              value={form.firstName}
              onChange={handleChange}
              maxLength={100}
              required
              {...getFieldAccessibility("firstName")}
            />

            <FieldError name="firstName" errors={errors} />
          </div>

          <div className="form-field">
            <label htmlFor="lastName">{t("Last name *")}</label>

            <input
              id="lastName"
              name="lastName"
              type="text"
              placeholder={t("Enter last name")}
              value={form.lastName}
              onChange={handleChange}
              maxLength={100}
              required
              {...getFieldAccessibility("lastName")}
            />

            <FieldError name="lastName" errors={errors} />
          </div>

          <div className="form-field full-width">
            <label htmlFor="mobileNumber">{t("Mobile number *")}</label>

            <input
              id="mobileNumber"
              name="mobileNumber"
              type="tel"
              placeholder={t("Enter mobile number")}
              value={form.mobileNumber}
              onChange={handleChange}
              maxLength={32}
              required
              {...getFieldAccessibility("mobileNumber")}
            />

            <FieldError name="mobileNumber" errors={errors} />
          </div>
        </div>
      </fieldset>

      <fieldset className="form-section" disabled={isSubmitting}>
        <legend>{t("Appointment details")}</legend>

        <div className="form-grid">
          <div className="form-field full-width">
            <label id="doctor-label" htmlFor="doctorId">
              {t("Select doctor *")}
            </label>

            <DoctorSelect
              doctors={settings.doctors}
              value={form.doctorId}
              onChange={handleChange}
              error={errors.doctorId}
            />

            <FieldError name="doctorId" errors={errors} />
          </div>

          <div className="form-field full-width">
            <label htmlFor="appointmentDate">{t("Preferred date *")}</label>

            <input
              id="appointmentDate"
              name="appointmentDate"
              type="date"
              min={today}
              max={maximumBookingDate}
              value={form.appointmentDate}
              onChange={handleChange}
              required
              {...getFieldAccessibility("appointmentDate")}
            />

            <FieldError name="appointmentDate" errors={errors} />
          </div>

          <fieldset
            className="time-selection full-width"
            {...getFieldAccessibility("appointmentTime")}
          >
            <legend>
              {t("Preferred time (")}
              {settings.timezone === "Asia/Kolkata" ? t("IST") : settings.timezone}
              ) *
            </legend>

            {(!form.doctorId || !form.appointmentDate) && (
              <p className="time-placeholder">
                {t("Select your preferred doctor and date to view time slots.")}
              </p>
            )}

            {form.doctorId &&
              form.appointmentDate &&
              (!validBookingDate || timeSlots.length === 0) && (
                <p className="time-placeholder">
                  {t("No remaining time slots for this date. Please select another date.")}
                </p>
              )}

            {availability.loading && (
              <p className="time-placeholder" role="status">
                {t("Checking appointment availability...")}
              </p>
            )}

            {availability.error && (
              <div className="availability-error" role="alert">
                <p>{t(availability.error)}</p>

                <button
                  type="button"
                  className="availability-refresh"
                  onClick={availability.refresh}
                >
                  {t("Try Again")}
                </button>
              </div>
            )}

            {availability.ready && availabilityEnabled && (
              <>
                <div
                  className="session-selector"
                  role="group"
                  aria-label={t("Appointment session")}
                >
                  {sessions.map((session) => {
                    const hasSlots =
                      getSessionSlots(timeSlots, session).length > 0;

                    const isActive = activeSession?.id === session.id;

                    return (
                      <button
                        key={session.id}
                        type="button"
                        className={`session-button ${isActive ? "active" : ""}`}
                        aria-pressed={isActive}
                        disabled={!hasSlots}
                        onClick={() => handleSessionChange(session.id)}
                      >
                        {t(session.label)}
                      </button>
                    );
                  })}
                </div>

                <div className="time-slot-grid">
                  {visibleSlots.map((slot) => {
                    const isBooked = bookedSlots.has(slot.value);
                    const isUnavailable = unavailableSlots.has(slot.value);
                    const isBlocked = isBooked || isUnavailable;

                    return (
                      <label
                        key={slot.value}
                        className={`time-slot-option ${
                          isUnavailable
                            ? "unavailable"
                            : isBooked
                              ? "booked"
                              : ""
                        }`}
                      >
                        <input
                          type="radio"
                          name="appointmentTime"
                          value={slot.value}
                          checked={
                            form.appointmentTime === slot.value && !isBlocked
                          }
                          onChange={handleChange}
                          disabled={isBlocked}
                          required
                          {...getFieldAccessibility("appointmentTime")}
                        />

                        <span className="time-slot">
                          <span>{language === "hi" ? slot.value : slot.label}</span>

                          {isUnavailable ? (
                            <span className="slot-status">{t("Unavailable")}</span>
                          ) : isBooked ? (
                            <span className="slot-status">{t("Booked")}</span>
                          ) : null}
                        </span>
                      </label>
                    );
                  })}
                </div>

                <p className="selected-time" aria-live="polite">
                  {allSlotsBlocked
                    ? t("All remaining slots are unavailable. Please select another date.")
                    : selectedSlot && !selectedTimeBlocked
                      ? t("Selected time: {time}", { time: language === "hi" ? selectedSlot.value : selectedSlot.label })
                      : t("Select your preferred time.")}
                </p>

                <button
                  type="button"
                  className="availability-refresh"
                  onClick={availability.refresh}
                >
                  {t("Refresh Availability")}
                </button>
              </>
            )}

            {(selectedTimeExpired || selectedTimeBlocked) &&
              !isSubmitting &&
              !hasPendingSubmission && (
                <p className="field-error" role="alert">
                  {t("Your selected time is no longer available. Please select another time.")}
                </p>
              )}

            <FieldError name="appointmentTime" errors={errors} />
          </fieldset>
        </div>
      </fieldset>

      <div className="appointment-notice">
        <strong>{t("Important information")}</strong>

        <ul>
          <li>
            {t("Online appointment requests are available for the")}{" "}
            <strong>{t("Lanka, Varanasi branch only.")}</strong>
          </li>

          <li>{t("Submitting a request does not confirm your appointment.")}</li>

          <li>
            {t("The actual consultation time is subject to availability and confirmation at the hospital reception.")}
          </li>

          <li>
            {t("Appointment fees must be paid at the hospital reception to confirm your appointment.")}
          </li>

          <li>
            <strong>{t("No online payment is required.")}</strong>
          </li>
        </ul>
      </div>

      {Object.values(errors).some(Boolean) && (
        <div className="validation-error" role="alert">
          {t("Please correct the highlighted fields before proceeding.")}
        </div>
      )}

      {submissionError && (
        <div className="validation-error" role="alert">
          {t(submissionError)}
        </div>
      )}

      {isSubmitting && (
        <div className="settings-loading" role="status">
          {t("Submitting your appointment request. Please wait...")}
        </div>
      )}

      <button
        type="submit"
        className="primary-button submit-button"
        disabled={
          isSubmitting ||
          (!hasPendingSubmission &&
            (availability.loading ||
              Boolean(availability.error) ||
              selectedTimeBlocked ||
              allSlotsBlocked))
        }
      >
        {isSubmitting
          ? t("Submitting Request...")
          : hasPendingSubmission
            ? t("Retry Appointment Request")
            : t("Submit Appointment Request")}
      </button>

      <p className="form-note">{t("* Required fields")}</p>
    </form>
  );
}
