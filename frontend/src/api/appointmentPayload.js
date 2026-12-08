
import {
  normalizeMobileNumber,
} from '../utils/appointmentValidation';

export function buildAppointmentPayload(form) {
  return {
    firstName: form.firstName.trim().normalize('NFC'),
    lastName: form.lastName.trim().normalize('NFC'),
    mobileNumber: normalizeMobileNumber(form.mobileNumber),
    doctorId: form.doctorId,
    appointmentTime:
      `${form.appointmentDate}T${form.appointmentTime}:00+05:30`,
  };
}
