import { describe, expect, it } from 'vitest';

import { buildAppointmentPayload } from './appointmentPayload';

const settings = {
  timezone: 'Asia/Kolkata',
  consultationStart: '09:00',
  consultationEnd: '18:00',
  slotIntervalMinutes: 15,
  minimumLeadTimeMinutes: 30,
  maximumAdvanceBookingDays: 60,
};

const validForm = {
  firstName: 'Dummy',
  lastName: 'Patient',
  mobileNumber: '9876543210',
  doctorId: 'DOC001',
  appointmentDate: '2026-12-10',
  appointmentTime: '09:15',
};

describe('Appointment payload generation', () => {
  it('generates the expected backend request payload', () => {
    expect(
      buildAppointmentPayload(validForm, settings)
    ).toEqual({
      firstName: 'Dummy',
      lastName: 'Patient',
      mobileNumber: '9876543210',
      doctorId: 'DOC001',
      appointmentTime: '2026-12-10T09:15:00+05:30',
    });
  });

  it('trims surrounding whitespace from patient names', () => {
    const payload = buildAppointmentPayload(
      {
        ...validForm,
        firstName: '  Dummy  ',
        lastName: '  Patient  ',
      },
      settings
    );

    expect(payload.firstName).toBe('Dummy');
    expect(payload.lastName).toBe('Patient');
  });

  it('normalizes Unicode patient names to NFC', () => {
    const payload = buildAppointmentPayload(
      {
        ...validForm,
        firstName: 'Jose\u0301',
        lastName: 'Garci\u0301a',
      },
      settings
    );

    expect(payload.firstName).toBe('José');
    expect(payload.lastName).toBe('García');
  });

  it.each([
    '+919876543210',
    '919876543210',
    '09876543210',
    '+91 98765 43210',
    '98765-43210',
  ])('normalizes mobile number %s', (mobileNumber) => {
    const payload = buildAppointmentPayload(
      { ...validForm, mobileNumber },
      settings
    );

    expect(payload.mobileNumber).toBe('9876543210');
  });

  it('preserves the selected doctor ID', () => {
    const payload = buildAppointmentPayload(
      {
        ...validForm,
        doctorId: 'DOC002',
      },
      settings
    );

    expect(payload.doctorId).toBe('DOC002');
  });

  it('combines appointment date and time correctly', () => {
    const payload = buildAppointmentPayload(
      {
        ...validForm,
        appointmentDate: '2026-12-20',
        appointmentTime: '14:30',
      },
      settings
    );

    expect(payload.appointmentTime)
      .toBe('2026-12-20T14:30:00+05:30');
  });

  it('uses the timezone supplied by backend settings', () => {
    const payload = buildAppointmentPayload(
      validForm,
      {
        ...settings,
        timezone: 'Asia/Dubai',
      }
    );

    expect(payload.appointmentTime)
      .toBe('2026-12-10T09:15:00+04:00');
  });

  it('includes only the required backend request fields', () => {
    const payload = buildAppointmentPayload(
      {
        ...validForm,
        patientId: 'UNEXPECTED',
        appointmentId: 'UNEXPECTED',
        readStatus: true,
        email: 'dummy@example.com',
      },
      settings
    );

    expect(Object.keys(payload).sort()).toEqual([
      'appointmentTime',
      'doctorId',
      'firstName',
      'lastName',
      'mobileNumber',
    ]);
  });

  it('does not modify the original form data', () => {
    const form = Object.freeze({
      ...validForm,
      firstName: '  Dummy  ',
      mobileNumber: '+91 98765 43210',
    });

    buildAppointmentPayload(form, settings);

    expect(form.firstName).toBe('  Dummy  ');
    expect(form.mobileNumber).toBe('+91 98765 43210');
  });
});
