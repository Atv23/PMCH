import { useEffect, useState } from "react";
import DoctorSelect from "./DoctorSelect";
import {
  getTodayIST,
  getMaximumBookingDateIST,
  generateTimeSlots,
} from "../utils/appointmentDateTime";
import { validateAppointment } from "../utils/appointmentValidation";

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
  if (!errors[name]) {
    return null;
  }

  return (
    <span id={`${name}-error`} className="field-error">
      {errors[name]}
    </span>
  );
}

export default function AppointmentForm() {
  const [form, setForm] = useState(initialForm);
  const [selectedSession, setSelectedSession] = useState("");
  const [errors, setErrors] = useState({});
  const [validationPassed, setValidationPassed] = useState(false);
  const [, setRefreshCounter] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setRefreshCounter((previous) => previous + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const today = getTodayIST();
  const maximumBookingDate = getMaximumBookingDateIST();
  const timeSlots = generateTimeSlots(form.appointmentDate);

  const availableSessions = sessions.filter(
    (session) => getSessionSlots(timeSlots, session).length > 0,
  );

  const activeSession =
    availableSessions.find((session) => session.id === selectedSession) ??
    availableSessions[0];

  const visibleSlots = activeSession
    ? getSessionSlots(timeSlots, activeSession)
    : [];

  function handleChange(event) {
    const { name, value } = event.target;

    if (name === "appointmentDate") {
      setSelectedSession("");
    }

    setForm((previous) => ({
      ...previous,
      [name]: value,
      ...(name === "appointmentDate" ? { appointmentTime: "" } : {}),
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: undefined,
      ...(name === "appointmentDate" ? { appointmentTime: undefined } : {}),
    }));

    setValidationPassed(false);
  }

  function handleSessionChange(sessionId) {
    if (activeSession?.id === sessionId) {
      return;
    }

    setSelectedSession(sessionId);

    setForm((previous) => ({
      ...previous,
      appointmentTime: "",
    }));

    setErrors((previous) => ({
      ...previous,
      appointmentTime: undefined,
    }));

    setValidationPassed(false);
  }

  function handleSubmit(event) {
    event.preventDefault();

    const validationErrors = validateAppointment(form);

    setErrors(validationErrors);

    setValidationPassed(Object.keys(validationErrors).length === 0);
  }

  function getFieldAccessibility(name) {
    return {
      "aria-invalid": Boolean(errors[name]),
      "aria-describedby": errors[name] ? `${name}-error` : undefined,
    };
  }

  return (
    <form
      className="appointment-form"
      onSubmit={handleSubmit}
      autoComplete="off"
      noValidate
    >
      <fieldset className="form-section">
        <legend>Patient details</legend>

        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="firstName">First name *</label>

            <input
              id="firstName"
              name="firstName"
              type="text"
              placeholder="Enter first name"
              value={form.firstName}
              onChange={handleChange}
              maxLength={100}
              required
              {...getFieldAccessibility("firstName")}
            />

            <FieldError name="firstName" errors={errors} />
          </div>

          <div className="form-field">
            <label htmlFor="lastName">Last name *</label>

            <input
              id="lastName"
              name="lastName"
              type="text"
              placeholder="Enter last name"
              value={form.lastName}
              onChange={handleChange}
              maxLength={100}
              required
              {...getFieldAccessibility("lastName")}
            />

            <FieldError name="lastName" errors={errors} />
          </div>

          <div className="form-field full-width">
            <label htmlFor="mobileNumber">Mobile number *</label>

            <input
              id="mobileNumber"
              name="mobileNumber"
              type="tel"
              placeholder="Enter mobile number"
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

      <fieldset className="form-section">
        <legend>Appointment details</legend>

        <div className="form-grid">
          <div className="form-field full-width">
            <label id="doctor-label" htmlFor="doctorId">
              Select doctor *
            </label>

            <DoctorSelect
              value={form.doctorId}
              onChange={handleChange}
              error={errors.doctorId}
            />

            <FieldError name="doctorId" errors={errors} />
          </div>

          <div className="form-field full-width">
            <label htmlFor="appointmentDate">Preferred date *</label>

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
            <legend>Preferred time (IST) *</legend>

            {!form.appointmentDate && (
              <p className="time-placeholder">
                Select your preferred date to view time slots.
              </p>
            )}

            {form.appointmentDate && timeSlots.length === 0 && (
              <p className="time-placeholder">
                No remaining time slots for this date. Please select another
                date.
              </p>
            )}

            {form.appointmentDate && timeSlots.length > 0 && (
              <>
                <div
                  className="session-selector"
                  role="group"
                  aria-label="Appointment session"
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
                        {session.label}
                      </button>
                    );
                  })}
                </div>

                <div className="time-slot-grid">
                  {visibleSlots.map((slot) => (
                    <label key={slot.value} className="time-slot-option">
                      <input
                        type="radio"
                        name="appointmentTime"
                        value={slot.value}
                        checked={form.appointmentTime === slot.value}
                        onChange={handleChange}
                        required
                        {...getFieldAccessibility("appointmentTime")}
                      />

                      <span className="time-slot">{slot.label}</span>
                    </label>
                  ))}
                </div>

                <p className="selected-time" aria-live="polite">
                  {form.appointmentTime &&
                  timeSlots.some((slot) => slot.value === form.appointmentTime)
                    ? `Selected time: ${
                        timeSlots.find(
                          (slot) => slot.value === form.appointmentTime,
                        )?.label
                      }`
                    : "Select your preferred time."}
                </p>
              </>
            )}

            <FieldError name="appointmentTime" errors={errors} />
          </fieldset>
        </div>
      </fieldset>

      <div className="appointment-notice">
        Submitting a request does not confirm your appointment.
      </div>

      {Object.values(errors).some(Boolean) && (
        <div className="validation-error" role="alert">
          Please correct the highlighted fields before proceeding.
        </div>
      )}

      {validationPassed && (
        <div className="validation-success" role="status">
          All fields are valid. API submission is not enabled yet. No
          appointment request has been created.
        </div>
      )}

      <button type="submit" className="primary-button submit-button">
        Submit Appointment Request
      </button>

      <p className="form-note">* Required fields</p>

      <p className="form-note">Development mode: validation only.</p>
    </form>
  );
}
