import { Temporal } from '@js-temporal/polyfill';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import AppointmentForm from './AppointmentForm';
import { doctors } from '../config/doctors';
import {
  AppointmentApiError,
  submitAppointment,
} from '../api/appointmentApi';

vi.mock('../api/appointmentApi', async (importOriginal) => {
  const actual = await importOriginal();

  return {
    ...actual,
    submitAppointment: vi.fn(),
  };
});

const settings = {
  timezone: 'Asia/Kolkata',
  consultationStart: '09:00',
  consultationEnd: '18:00',
  slotIntervalMinutes: 15,
  minimumLeadTimeMinutes: 30,
  maximumAdvanceBookingDays: 60,
};

const appointmentId =
  '12345678-1234-4234-8234-123456789abc';

const fixedTime = '2026-12-09T04:30:00Z';

function getFirstName() {
  return screen.getByLabelText(/first name/i);
}

function getLastName() {
  return screen.getByLabelText(/last name/i);
}

function getMobileNumber() {
  return screen.getByLabelText(/mobile number/i);
}

function getDateInput() {
  return screen.getByLabelText(/preferred date/i);
}

function getDoctorTrigger() {
  return screen.getByRole('button', {
    name: /^select doctor/i,
  });
}

function getSubmitButton() {
  return screen.getByRole('button', {
    name: /^submit appointment request$/i,
  });
}

function selectDate(date = '2026-12-10') {
  fireEvent.change(getDateInput(), {
    target: { value: date },
  });
}

async function selectDoctor(user, doctor = doctors[0]) {
  await user.click(getDoctorTrigger());

  const options = screen.getByRole('group', {
    name: /select doctor/i,
  });

  await user.click(
    within(options).getByRole('button', {
      name: (name) =>
        name.includes(doctor.name) &&
        name.includes(doctor.specialization),
    })
  );
}

async function fillValidForm(user) {
  fireEvent.change(getFirstName(), {
    target: { value: 'Dummy' },
  });

  fireEvent.change(getLastName(), {
    target: { value: 'Patient' },
  });

  fireEvent.change(getMobileNumber(), {
    target: { value: '+91 98765 43210' },
  });

  await selectDoctor(user);

  selectDate();

  await user.click(
    screen.getByRole('radio', {
      name: '9:15 AM',
    })
  );
}

function createDeferredResponse() {
  let resolve;

  const promise = new Promise((resolvePromise) => {
    resolve = resolvePromise;
  });

  return { promise, resolve };
}

describe('Appointment form', () => {
  beforeEach(() => {
    submitAppointment.mockReset();

    vi.spyOn(Temporal.Now, 'instant')
      .mockReturnValue(Temporal.Instant.from(fixedTime));

    vi.spyOn(Temporal.Now, 'plainDateISO')
      .mockImplementation((timezone) =>
        Temporal.Now.instant()
          .toZonedDateTimeISO(timezone)
          .toPlainDate()
      );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders all required patient and appointment fields', () => {
    render(<AppointmentForm settings={settings} />);

    expect(getFirstName()).toBeRequired();
    expect(getLastName()).toBeRequired();
    expect(getMobileNumber()).toBeRequired();
    expect(getDateInput()).toBeRequired();
    expect(getDoctorTrigger()).toBeInTheDocument();
    expect(getSubmitButton()).toBeEnabled();
  });

  it('starts with empty patient and appointment details', () => {
    render(<AppointmentForm settings={settings} />);

    expect(getFirstName()).toHaveValue('');
    expect(getLastName()).toHaveValue('');
    expect(getMobileNumber()).toHaveValue('');
    expect(getDateInput()).toHaveValue('');

    expect(getDoctorTrigger())
      .toHaveTextContent('Choose a doctor');
  });

  it('applies the configured minimum and maximum dates', () => {
    render(<AppointmentForm settings={settings} />);

    expect(getDateInput())
      .toHaveAttribute('min', '2026-12-09');

    expect(getDateInput())
      .toHaveAttribute('max', '2027-02-07');
  });

  it('respects a customized advance booking window', () => {
    render(
      <AppointmentForm
        settings={{
          ...settings,
          maximumAdvanceBookingDays: 7,
        }}
      />
    );

    expect(getDateInput())
      .toHaveAttribute('max', '2026-12-16');
  });

  it('does not display time slots before date selection', () => {
    render(<AppointmentForm settings={settings} />);

    expect(
      screen.getByText(
        'Select your preferred date to view time slots.'
      )
    ).toBeInTheDocument();

    expect(screen.queryAllByRole('radio'))
      .toHaveLength(0);
  });

  it('displays morning slots after selecting a future date', () => {
    render(<AppointmentForm settings={settings} />);

    selectDate();

    expect(
      screen.getByRole('button', { name: 'Morning' })
    ).toHaveAttribute('aria-pressed', 'true');

    expect(screen.getAllByRole('radio'))
      .toHaveLength(12);

    expect(
      screen.getByRole('radio', { name: '9:00 AM' })
    ).toBeInTheDocument();
  });

  it('displays the selected appointment time', async () => {
    const user = userEvent.setup();

    render(<AppointmentForm settings={settings} />);

    selectDate();

    const slot = screen.getByRole('radio', {
      name: '9:15 AM',
    });

    await user.click(slot);

    expect(slot).toBeChecked();

    expect(screen.getByText('Selected time: 9:15 AM'))
      .toBeInTheDocument();
  });

  it('clears the selected time when the date changes', async () => {
    const user = userEvent.setup();

    render(<AppointmentForm settings={settings} />);

    selectDate();

    await user.click(
      screen.getByRole('radio', { name: '9:15 AM' })
    );

    selectDate('2026-12-11');

    expect(
      screen.getByRole('radio', { name: '9:15 AM' })
    ).not.toBeChecked();

    expect(screen.getByText('Select your preferred time.'))
      .toBeInTheDocument();
  });

  it('clears the selected time when the session changes', async () => {
    const user = userEvent.setup();

    render(<AppointmentForm settings={settings} />);

    selectDate();

    await user.click(
      screen.getByRole('radio', { name: '9:15 AM' })
    );

    await user.click(
      screen.getByRole('button', { name: 'Afternoon' })
    );

    expect(
      screen.getByRole('button', { name: 'Afternoon' })
    ).toHaveAttribute('aria-pressed', 'true');

    expect(
      screen.getByRole('radio', { name: '12:00 PM' })
    ).not.toBeChecked();

    expect(screen.getByText('Select your preferred time.'))
      .toBeInTheDocument();
  });

  it('excludes same-day slots within the minimum lead time', () => {
    render(<AppointmentForm settings={settings} />);

    selectDate('2026-12-09');

    expect(
      screen.queryByRole('radio', { name: '10:15 AM' })
    ).not.toBeInTheDocument();

    expect(
      screen.getByRole('radio', { name: '10:30 AM' })
    ).toBeInTheDocument();
  });

  it('disables sessions that have no remaining slots', () => {
    Temporal.Now.instant.mockReturnValue(
      Temporal.Instant.from('2026-12-09T07:30:00Z')
    );

    render(<AppointmentForm settings={settings} />);

    selectDate('2026-12-09');

    expect(
      screen.getByRole('button', { name: 'Morning' })
    ).toBeDisabled();

    expect(
      screen.getByRole('button', { name: 'Afternoon' })
    ).toHaveAttribute('aria-pressed', 'true');
  });

  it('displays a message when no time slots remain', () => {
    Temporal.Now.instant.mockReturnValue(
      Temporal.Instant.from('2026-12-09T13:00:00Z')
    );

    render(<AppointmentForm settings={settings} />);

    selectDate('2026-12-09');

    expect(
      screen.getByText(/no remaining time slots for this date/i)
    ).toBeInTheDocument();

    expect(screen.queryAllByRole('radio'))
      .toHaveLength(0);
  });

  it('warns when a previously selected time expires', async () => {
    const user = userEvent.setup();

    const { rerender } = render(
      <AppointmentForm settings={settings} />
    );

    selectDate('2026-12-09');

    await user.click(
      screen.getByRole('radio', { name: '10:30 AM' })
    );

    Temporal.Now.instant.mockReturnValue(
      Temporal.Instant.from('2026-12-09T04:31:00Z')
    );

    rerender(<AppointmentForm settings={settings} />);

    expect(screen.getByRole('alert'))
      .toHaveTextContent(
        'Your selected time is no longer available.'
      );

    expect(
      screen.queryByRole('radio', { name: '10:30 AM' })
    ).not.toBeInTheDocument();
  });

  it('displays the configured hospital timezone', () => {
    render(
      <AppointmentForm
        settings={{
          ...settings,
          timezone: 'Asia/Dubai',
        }}
      />
    );

    expect(
      screen.getByText(/preferred time.*Asia\/Dubai/i)
    ).toBeInTheDocument();
  });

  it('rejects an empty form without calling the API', async () => {
    const user = userEvent.setup();

    render(<AppointmentForm settings={settings} />);

    await user.click(getSubmitButton());

    expect(getFirstName())
      .toHaveAttribute('aria-invalid', 'true');

    expect(getLastName())
      .toHaveAttribute('aria-invalid', 'true');

    expect(getMobileNumber())
      .toHaveAttribute('aria-invalid', 'true');

    expect(getDoctorTrigger())
      .toHaveAttribute('aria-invalid', 'true');

    expect(getDateInput())
      .toHaveAttribute('aria-invalid', 'true');

    expect(screen.getByRole('alert'))
      .toHaveTextContent(
        'Please correct the highlighted fields before proceeding.'
      );

    expect(submitAppointment).not.toHaveBeenCalled();
  });

  it('clears a field validation error when its value changes', async () => {
    const user = userEvent.setup();

    render(<AppointmentForm settings={settings} />);

    await user.click(getSubmitButton());

    fireEvent.change(getFirstName(), {
      target: { value: 'Dummy' },
    });

    expect(getFirstName())
      .toHaveAttribute('aria-invalid', 'false');

    expect(getLastName())
      .toHaveAttribute('aria-invalid', 'true');
  });

  it('rejects invalid patient details without calling the API', async () => {
    const user = userEvent.setup();

    render(<AppointmentForm settings={settings} />);

    await fillValidForm(user);

    fireEvent.change(getFirstName(), {
      target: { value: 'Dummy123' },
    });

    await user.click(getSubmitButton());

    expect(getFirstName())
      .toHaveAttribute('aria-invalid', 'true');

    expect(submitAppointment).not.toHaveBeenCalled();
  });

  it('submits the correct normalized appointment payload', async () => {
    const user = userEvent.setup();

    submitAppointment.mockResolvedValue({
      appointmentId,
    });

    render(<AppointmentForm settings={settings} />);

    await fillValidForm(user);
    await user.click(getSubmitButton());

    expect(submitAppointment)
      .toHaveBeenCalledExactlyOnceWith({
        firstName: 'Dummy',
        lastName: 'Patient',
        mobileNumber: '9876543210',
        doctorId: doctors[0].id,
        appointmentTime: '2026-12-10T09:15:00+05:30',
      }, expect.any(String));

    expect(
      await screen.findByText(appointmentId)
    ).toBeInTheDocument();
  });

  it('disables form controls while submission is pending', async () => {
    const user = userEvent.setup();
    const pending = createDeferredResponse();

    submitAppointment.mockReturnValue(pending.promise);

    render(<AppointmentForm settings={settings} />);

    await fillValidForm(user);
    await user.click(getSubmitButton());

    expect(
      screen.getByRole('button', {
        name: 'Submitting Request...',
      })
    ).toBeDisabled();

    expect(getFirstName()).toBeDisabled();
    expect(getLastName()).toBeDisabled();
    expect(getMobileNumber()).toBeDisabled();
    expect(getDoctorTrigger()).toBeDisabled();
    expect(getDateInput()).toBeDisabled();

    expect(
      screen.getByRole('radio', { name: '9:15 AM' })
    ).toBeDisabled();

    expect(screen.getByRole('status'))
      .toHaveTextContent(
        'Submitting your appointment request.'
      );

    await act(async () => {
      pending.resolve({ appointmentId });
    });
  });

  it('prevents concurrent appointment submissions', async () => {
    const user = userEvent.setup();
    const pending = createDeferredResponse();

    submitAppointment.mockReturnValue(pending.promise);

    render(<AppointmentForm settings={settings} />);

    await fillValidForm(user);

    const form = getSubmitButton().closest('form');

    act(() => {
      fireEvent.submit(form);
      fireEvent.submit(form);
      fireEvent.submit(form);
    });

    expect(submitAppointment).toHaveBeenCalledTimes(1);

    await act(async () => {
      pending.resolve({ appointmentId });
    });
  });

  it('displays successful submission without confirming the appointment', async () => {
    const user = userEvent.setup();

    submitAppointment.mockResolvedValue({
      appointmentId,
    });

    render(<AppointmentForm settings={settings} />);

    await fillValidForm(user);
    await user.click(getSubmitButton());

    expect(
      await screen.findByRole('heading', {
        name: 'Appointment request submitted successfully',
      })
    ).toBeInTheDocument();

    expect(screen.getByText(appointmentId))
      .toBeInTheDocument();

    expect(
      screen.getByText(/this does not confirm your appointment/i)
    ).toBeInTheDocument();

    expect(screen.queryByLabelText(/first name/i))
      .not.toBeInTheDocument();
  });

  it('resets the form when another appointment is requested', async () => {
    const user = userEvent.setup();

    submitAppointment.mockResolvedValue({
      appointmentId,
    });

    render(<AppointmentForm settings={settings} />);

    await fillValidForm(user);
    await user.click(getSubmitButton());

    await user.click(
      await screen.findByRole('button', {
        name: 'Submit Another Appointment Request',
      })
    );

    expect(getFirstName()).toHaveValue('');
    expect(getLastName()).toHaveValue('');
    expect(getMobileNumber()).toHaveValue('');
    expect(getDateInput()).toHaveValue('');

    expect(getDoctorTrigger())
      .toHaveTextContent('Choose a doctor');

    expect(screen.queryByText(appointmentId))
      .not.toBeInTheDocument();

    expect(screen.queryAllByRole('radio'))
      .toHaveLength(0);

    expect(screen.queryByRole('alert'))
      .not.toBeInTheDocument();

    expect(submitAppointment).toHaveBeenCalledTimes(1);
  });

  it('handles backend rejection and preserves form details', async () => {
    const user = userEvent.setup();

    submitAppointment.mockRejectedValue(
      new AppointmentApiError('Rejected', 400)
    );

    render(<AppointmentForm settings={settings} />);

    await fillValidForm(user);
    await user.click(getSubmitButton());

    expect(await screen.findByRole('alert'))
      .toHaveTextContent(
        'Your appointment request was rejected.'
      );

    expect(getFirstName()).toHaveValue('Dummy');
    expect(getLastName()).toHaveValue('Patient');

    expect(getMobileNumber())
      .toHaveValue('+91 98765 43210');

    expect(getDateInput()).toHaveValue('2026-12-10');

    expect(getDoctorTrigger())
      .toHaveTextContent(doctors[0].name);

    expect(
      screen.getByRole('radio', { name: '9:15 AM' })
    ).toBeChecked();

    expect(getSubmitButton()).toBeEnabled();

    expect(screen.queryByRole('status'))
      .not.toBeInTheDocument();

    expect(submitAppointment).toHaveBeenCalledTimes(1);
  });

  it.each([null, 500, 201])(
    'handles uncertain submission outcome with status %s',
    async (status) => {
      const user = userEvent.setup();

      submitAppointment.mockRejectedValue(
        new AppointmentApiError('Uncertain outcome', status)
      );

      render(<AppointmentForm settings={settings} />);

      await fillValidForm(user);
      await user.click(getSubmitButton());

      expect(await screen.findByRole('alert'))
        .toHaveTextContent(
          'We could not verify whether your appointment request was received.'
        );

      expect(getFirstName()).toHaveValue('Dummy');
      expect(getLastName()).toHaveValue('Patient');
      expect(getFirstName()).toBeEnabled();
      expect(getSubmitButton()).toBeEnabled();

      expect(screen.queryByRole('status'))
        .not.toBeInTheDocument();

      expect(submitAppointment).toHaveBeenCalledTimes(1);
    }
  );

  it('clears the previous rejection message when details change', async () => {
    const user = userEvent.setup();

    submitAppointment.mockRejectedValue(
      new AppointmentApiError('Rejected', 400)
    );

    render(<AppointmentForm settings={settings} />);

    await fillValidForm(user);
    await user.click(getSubmitButton());

    await screen.findByRole('alert');

    fireEvent.change(getFirstName(), {
      target: { value: 'Test' },
    });

    expect(screen.queryByRole('alert'))
      .not.toBeInTheDocument();
  });
  it('reuses the submission key after an uncertain outcome', async () => {
    const user = userEvent.setup();

    submitAppointment
      .mockRejectedValueOnce(
        new AppointmentApiError('Connection lost')
      )
      .mockResolvedValueOnce({ appointmentId });

    render(<AppointmentForm settings={settings} />);

    await fillValidForm(user);
    await user.click(getSubmitButton());

    await screen.findByRole('alert');

    await user.click(getSubmitButton());

    expect(await screen.findByText(appointmentId))
      .toBeInTheDocument();

    expect(submitAppointment).toHaveBeenCalledTimes(2);

    expect(submitAppointment.mock.calls[0])
      .toEqual(submitAppointment.mock.calls[1]);
  });
});