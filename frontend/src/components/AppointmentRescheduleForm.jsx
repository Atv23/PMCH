import { useEffect, useState } from "react";
import "./AppointmentForm.css";

import useAppointmentAvailability from "../hooks/useAppointmentAvailability";

import {
  getTodayInHospitalTimezone,
  getMaximumBookingDate,
  generateTimeSlots,
  buildAppointmentDateTime,
} from "../utils/appointmentDateTime";

export default function AppointmentRescheduleForm({
  appointment,
  settings,
  busy,
  onReschedule,
  onClose,
}) {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [, setRefreshCounter] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setRefreshCounter((previous) => previous + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const today = getTodayInHospitalTimezone(settings);
  const maximumDate = getMaximumBookingDate(settings);

  const slots = generateTimeSlots(date, settings);

  const validDate = Boolean(date) && date >= today && date <= maximumDate;

  const availability = useAppointmentAvailability(
    appointment.doctorId,
    date,
    validDate && slots.length > 0,
  );

  const bookedSlots = new Set(availability.bookedSlots);
  const unavailableSlots = new Set(availability.unavailableSlots);

  const blockedSlots = new Set([...bookedSlots, ...unavailableSlots]);

  const selectedSlot = slots.find((slot) => slot.value === time);

  const canSubmit =
    !busy &&
    validDate &&
    availability.ready &&
    Boolean(selectedSlot) &&
    !blockedSlots.has(time);

  function handleDateChange(event) {
    setDate(event.target.value);
    setTime("");
    availability.refresh();
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (!canSubmit) {
      return;
    }

    const appointmentTime = buildAppointmentDateTime(date, time, settings);

    if (
      !window.confirm(
        `Change your appointment to ${date} at ${selectedSlot.label}?`,
      )
    ) {
      return;
    }

    onReschedule(appointmentTime);
  }

  return (
    <form
      className="appointment-form reschedule-form"
      onSubmit={handleSubmit}
      aria-busy={busy}
    >
      <h2>Reschedule Appointment</h2>

      <p>
        Select a new appointment date and time. Your patient details and doctor
        will remain unchanged.
      </p>

      <fieldset className="form-section" disabled={busy}>
        <legend>New appointment details</legend>

        <div className="form-field">
          <label htmlFor="reschedule-date">New appointment date</label>

          <input
            id="reschedule-date"
            type="date"
            min={today}
            max={maximumDate}
            value={date}
            onChange={handleDateChange}
            required
          />
        </div>

        <fieldset className="time-selection">
          <legend>
            New appointment time (
            {settings.timezone === "Asia/Kolkata" ? "IST" : settings.timezone})
          </legend>

          {!date && (
            <p className="time-placeholder">
              Select a date to view available appointment slots.
            </p>
          )}

          {date && (!validDate || slots.length === 0) && (
            <p className="time-placeholder">
              No remaining appointment slots for this date. Please select
              another date.
            </p>
          )}

          {availability.loading && (
            <p className="time-placeholder" role="status">
              Checking appointment availability...
            </p>
          )}

          {availability.error && (
            <div className="availability-error" role="alert">
              <p>{availability.error}</p>

              <button
                type="button"
                className="availability-refresh"
                onClick={availability.refresh}
              >
                Try Again
              </button>
            </div>
          )}

          {availability.ready && validDate && (
            <>
              <div className="time-slot-grid">
                {slots.map((slot) => {
                  const isBooked = bookedSlots.has(slot.value);
                  const isUnavailable = unavailableSlots.has(slot.value);
                  const isBlocked = isBooked || isUnavailable;

                  return (
                    <label
                      key={slot.value}
                      className={`time-slot-option ${
                        isUnavailable ? "unavailable" : isBooked ? "booked" : ""
                      }`}
                    >
                      <input
                        type="radio"
                        name="reschedule-time"
                        value={slot.value}
                        checked={time === slot.value && !isBlocked}
                        disabled={isBlocked}
                        onChange={() => setTime(slot.value)}
                      />

                      <span className="time-slot">
                        <span>{slot.label}</span>

                        {isUnavailable ? (
                          <span className="slot-status">Unavailable</span>
                        ) : isBooked ? (
                          <span className="slot-status">Booked</span>
                        ) : null}
                      </span>
                    </label>
                  );
                })}
              </div>

              <p className="selected-time" aria-live="polite">
                {slots.every((slot) => blockedSlots.has(slot.value))
                  ? "All remaining slots are unavailable."
                  : selectedSlot && !blockedSlots.has(time)
                    ? `Selected time: ${selectedSlot.label}`
                    : "Select your preferred time."}
              </p>

              <button
                type="button"
                className="availability-refresh"
                onClick={availability.refresh}
              >
                Refresh Availability
              </button>
            </>
          )}

          {time && (!selectedSlot || blockedSlots.has(time)) && (
            <p className="field-error" role="alert">
              Your selected time is no longer available. Please select another
              time.
            </p>
          )}
        </fieldset>
      </fieldset>

      <div className="management-actions">
        <button type="submit" className="primary-button" disabled={!canSubmit}>
          {busy ? "Rescheduling..." : "Confirm Reschedule"}
        </button>

        <button
          type="button"
          className="management-secondary-button"
          onClick={onClose}
          disabled={busy}
        >
          Go Back
        </button>
      </div>
    </form>
  );
}
