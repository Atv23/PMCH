import { Temporal } from '@js-temporal/polyfill';

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import {
  normalizeMobileNumber,
  validateAppointment,
} from './appointmentValidation';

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

describe('Mobile number normalization', () => {
  it.each([
    '9876543210',
    '+919876543210',
    '919876543210',
    '09876543210',
    '+91 98765 43210',
    '98765-43210',
    '(98765) 43210',
  ])('normalizes %s correctly', (mobileNumber) => {
    expect(normalizeMobileNumber(mobileNumber))
      .toBe('9876543210');
  });
});

describe('Appointment validation', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-09T04:30:00Z'));

    vi.spyOn(Temporal.Now, 'instant').mockImplementation(() =>
      Temporal.Instant.fromEpochMilliseconds(Date.now())
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('accepts a valid appointment form', () => {
    expect(
      validateAppointment(validForm, settings)
    ).toEqual({});
  });

  it.each([
    'firstName',
    'lastName',
    'mobileNumber',
    'doctorId',
    'appointmentDate',
    'appointmentTime',
  ])('rejects an empty %s field', (field) => {
    const errors = validateAppointment(
      {
        ...validForm,
        [field]: '',
      },
      settings
    );

    expect(errors[field]).toBeTruthy();
  });

  it.each([
    'Patient123',
    '12345',
    'Patient@',
    'Patient!',
    '---',
    '   ',
  ])('rejects invalid first name: %s', (firstName) => {
    const errors = validateAppointment(
      { ...validForm, firstName },
      settings
    );

    expect(errors.firstName).toBeTruthy();
  });

  it.each([
    'Anne-Marie',
    "O'Connor",
    'José',
    'अनिता',
    'ಮೀರಾ',
    'A. Kumar',
  ])('accepts valid name: %s', (firstName) => {
    const errors = validateAppointment(
      { ...validForm, firstName },
      settings
    );

    expect(errors.firstName).toBeUndefined();
  });

  it('rejects numbers in the last name', () => {
    const errors = validateAppointment(
      {
        ...validForm,
        lastName: 'Patient123',
      },
      settings
    );

    expect(errors.lastName).toBeTruthy();
  });

  it.each([
    'firstName',
    'lastName',
  ])('rejects %s longer than 100 characters', (field) => {
    const errors = validateAppointment(
      {
        ...validForm,
        [field]: 'A'.repeat(101),
      },
      settings
    );

    expect(errors[field]).toBeTruthy();
  });

  it.each([
    '1234567890',
    '987654321',
    '98765432101',
    'abcdefghij',
    '+449876543210',
    '98765@43210',
  ])('rejects invalid mobile number: %s', (mobileNumber) => {
    const errors = validateAppointment(
      { ...validForm, mobileNumber },
      settings
    );

    expect(errors.mobileNumber).toBeTruthy();
  });

  it('rejects a mobile input longer than 32 characters', () => {
    const errors = validateAppointment(
      {
        ...validForm,
        mobileNumber: ' '.repeat(23) + '9876543210',
      },
      settings
    );

    expect(errors.mobileNumber).toBeTruthy();
  });

  it('accepts a formatted Indian mobile number', () => {
    expect(
      validateAppointment(
        {
          ...validForm,
          mobileNumber: '+91 98765 43210',
        },
        settings
      )
    ).toEqual({});
  });

  it('rejects an unknown doctor', () => {
    const errors = validateAppointment(
      {
        ...validForm,
        doctorId: 'INVALID_DOCTOR',
      },
      settings
    );

    expect(errors.doctorId).toBeTruthy();
  });

  it.each([
    'invalid-date',
    '2026-02-30',
    '2026-12-08',
    '2027-02-08',
  ])('rejects invalid appointment date: %s', (appointmentDate) => {
    const errors = validateAppointment(
      { ...validForm, appointmentDate },
      settings
    );

    expect(errors.appointmentDate).toBeTruthy();
  });

  it.each([
    '08:45',
    '18:00',
    '09:10',
    '25:00',
    'invalid-time',
  ])('rejects invalid appointment time: %s', (appointmentTime) => {
    const errors = validateAppointment(
      { ...validForm, appointmentTime },
      settings
    );

    expect(errors.appointmentTime).toBeTruthy();
  });

  it('rejects a same-day slot within the lead time', () => {
    const errors = validateAppointment(
      {
        ...validForm,
        appointmentDate: '2026-12-09',
        appointmentTime: '10:15',
      },
      settings
    );

    expect(errors.appointmentTime).toBeTruthy();
  });

  it('accepts a slot at the exact lead-time boundary', () => {
    expect(
      validateAppointment(
        {
          ...validForm,
          appointmentDate: '2026-12-09',
          appointmentTime: '10:30',
        },
        settings
      )
    ).toEqual({});
  });

  it('respects a configurable advance booking window', () => {
    const errors = validateAppointment(
      {
        ...validForm,
        appointmentDate: '2026-12-17',
      },
      {
        ...settings,
        maximumAdvanceBookingDays: 7,
      }
    );

    expect(errors.appointmentDate).toBeTruthy();
  });

  it('respects a configurable slot interval', () => {
    const errors = validateAppointment(
      validForm,
      {
        ...settings,
        slotIntervalMinutes: 30,
      }
    );

    expect(errors.appointmentTime).toBeTruthy();
  });

  it('respects configurable consultation hours', () => {
    const errors = validateAppointment(
      validForm,
      {
        ...settings,
        consultationStart: '10:00',
      }
    );

    expect(errors.appointmentTime).toBeTruthy();
  });
});
