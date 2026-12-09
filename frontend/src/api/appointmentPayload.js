import {
  normalizeMobileNumber,
} from '../utils/appointmentValidation';

import {
  buildAppointmentDateTime,
} from '../utils/appointmentDateTime';

export function buildAppointmentPayload(form, settings) {
  return {
    firstName: form.firstName.trim().normalize('NFC'),

    lastName: form.lastName.trim().normalize('NFC'),

    mobileNumber: normalizeMobileNumber(form.mobileNumber),

    doctorId: form.doctorId,

    appointmentTime: buildAppointmentDateTime(
      form.appointmentDate,
      form.appointmentTime,
      settings
    ),
  };
}
