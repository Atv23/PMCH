import { doctors } from '../config/doctors';

import {
  getTodayInHospitalTimezone,
  getMaximumBookingDate,
  generateTimeSlots,
} from './appointmentDateTime';

function isValidName(value) {
  const name = value.trim().normalize('NFC');

  return (
    /\p{L}/u.test(name) &&
    /^[\p{L}\p{M} .'\u2019-]+$/u.test(name)
  );
}

export function normalizeMobileNumber(value) {
  return value
    .replace(/[\s()-]/g, '')
    .replace(/^(?:\+91|91|0)(?=[6-9]\d{9}$)/, '');
}

export function validateAppointment(
  form,
  settings
) {
  const errors = {};

  // First name validation
  if (!form.firstName.trim()) {
    errors.firstName = 'Please enter your first name.';
  } else if (form.firstName.length > 100) {
    errors.firstName =
      'First name must not exceed 100 characters.';
  } else if (!isValidName(form.firstName)) {
    errors.firstName =
      'Please enter a valid first name without numbers or invalid symbols.';
  }

  // Last name validation
  if (!form.lastName.trim()) {
    errors.lastName = 'Please enter your last name.';
  } else if (form.lastName.length > 100) {
    errors.lastName =
      'Last name must not exceed 100 characters.';
  } else if (!isValidName(form.lastName)) {
    errors.lastName =
      'Please enter a valid last name without numbers or invalid symbols.';
  }

  // Mobile number validation
  const mobileNumber = normalizeMobileNumber(
    form.mobileNumber
  );

  if (!form.mobileNumber.trim()) {
    errors.mobileNumber =
      'Please enter your mobile number.';
  } else if (
    form.mobileNumber.length > 32 ||
    !/^[6-9]\d{9}$/.test(mobileNumber)
  ) {
    errors.mobileNumber =
      'Please enter a valid Indian mobile number.';
  }

  // Doctor validation
  if (!doctors.some((doctor) => doctor.id === form.doctorId)) {
    errors.doctorId = 'Please select a doctor.';
  }

  // Appointment date validation
  if (!form.appointmentDate) {
    errors.appointmentDate =
      'Please select a preferred date.';
  } else if (
    !/^\d{4}-\d{2}-\d{2}$/.test(form.appointmentDate) ||
    Number.isNaN(Date.parse(form.appointmentDate)) ||
    new Date(form.appointmentDate)
      .toISOString()
      .slice(0, 10) !== form.appointmentDate
  ) {
    errors.appointmentDate =
      'Please select a valid date.';
  } else if (
    form.appointmentDate < getTodayInHospitalTimezone(settings)
  ) {
    errors.appointmentDate =
      'Please select today or a future date.';
  } else if (
    form.appointmentDate >
    getMaximumBookingDate(settings)
  ) {
    errors.appointmentDate =
      `Appointments can be requested up to ${
        settings.maximumAdvanceBookingDays
      } days in advance.`;
  }

  // Appointment time validation
  if (!errors.appointmentDate) {
    const validSlots = generateTimeSlots(
      form.appointmentDate,
      settings
    );

    if (validSlots.length === 0) {
      errors.appointmentTime =
        'No remaining time slots. Please select another date.';
    } else if (!form.appointmentTime) {
      errors.appointmentTime =
        'Please select a preferred time.';
    } else if (
      !validSlots.some(
        (slot) => slot.value === form.appointmentTime
      )
    ) {
      errors.appointmentTime =
        'This time slot is no longer valid. Please select another time.';
    }
  }

  return errors;
}
