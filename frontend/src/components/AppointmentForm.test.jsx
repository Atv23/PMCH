import { LanguageProvider } from "../i18n/LanguageProvider";
import { useLanguage } from "../i18n/useLanguage";
import { Temporal } from "@js-temporal/polyfill";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import AppointmentForm from "./AppointmentForm";
import { doctors } from "../test/fixtures/doctors";
import { AppointmentApiError, submitAppointment } from "../api/appointmentApi";

const availabilityState = vi.hoisted(() => ({
  ready: true,
  loading: false,
  error: "",
  bookedSlots: [],
  unavailableSlots: [],
  refresh: vi.fn(),
}));

vi.mock("../hooks/useAppointmentAvailability", () => ({
  default: () => availabilityState,
}));

vi.mock("../api/appointmentApi", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, submitAppointment: vi.fn() };
});

const settings = {
  timezone: "Asia/Kolkata",
  consultationStart: "10:00",
  consultationEnd: "16:00",
  sundayConsultationStart: "11:00",
  sundayConsultationEnd: "13:00",
  slotIntervalMinutes: 15,
  minimumLeadTimeMinutes: 30,
  maximumAdvanceBookingDays: 3,
  doctors,
};

const appointmentReference = "K7M4X9P2";
const fixedTime = "2026-12-09T04:30:00Z";

const firstName = () => screen.getByLabelText(/first name/i);
const lastName = () => screen.getByLabelText(/last name/i);
const mobileNumber = () => screen.getByLabelText(/mobile number/i);
const dateInput = () => screen.getByLabelText(/preferred date/i);
const doctorTrigger = () => screen.getByRole("button", { name: /^select doctor/i });
const submitButton = () => screen.getByRole("button", {
  name: /^(submit|retry) appointment request$/i,
});

function selectDate(date = "2026-12-10") {
  fireEvent.change(dateInput(), { target: { value: date } });
}

async function selectDoctor(user, doctor = doctors[0]) {
  await user.click(doctorTrigger());
  const options = screen.getByRole("group", { name: /select doctor/i });
  await user.click(within(options).getByRole("button", {
    name: (name) => name.includes(doctor.name) &&
      name.includes(doctor.specialization),
  }));
}

async function chooseSlot(user, time = "10:15 AM") {
  await user.click(screen.getByRole("radio", { name: time }));
}

async function prepareSelection(user, date = "2026-12-10") {
  await selectDoctor(user);
  selectDate(date);
}

async function fillValidForm(user) {
  fireEvent.change(firstName(), { target: { value: "Dummy" } });
  fireEvent.change(lastName(), { target: { value: "Patient" } });
  fireEvent.change(mobileNumber(), { target: { value: "+91 98765 43210" } });
  await prepareSelection(user);
  await chooseSlot(user);
}

function deferred() {
  let resolve;
  const promise = new Promise((complete) => { resolve = complete; });
  return { promise, resolve };
}

function LanguageToggle() {
  const { language, setLanguage } = useLanguage();
  return <button onClick={() => setLanguage(language === "en" ? "hi" : "en")}>Switch</button>;
}

describe("Appointment form", () => {
  it("translates current validation errors without resetting the booking draft", async () => {
    const user = userEvent.setup();
    render(
      <LanguageProvider>
        <LanguageToggle />
        <AppointmentForm settings={settings} />
      </LanguageProvider>,
    );
    await user.type(firstName(), "Demo");
    await user.click(submitButton());
    expect(screen.getByText("Please enter your last name.")).toBeVisible();
    await user.click(screen.getByText("Switch"));
    expect(screen.getByPlaceholderText("अपना नाम लिखें")).toHaveValue("Demo");
    expect(screen.getByText("अपना उपनाम लिखें।")).toBeVisible();
    expect(screen.getByText("अपॉइंटमेंट अनुरोध भेजें")).toBeVisible();
    await user.click(screen.getByText("Switch"));
    expect(firstName()).toHaveValue("Demo");
    expect(submitAppointment).not.toHaveBeenCalled();
  });

  beforeEach(() => {
    submitAppointment.mockReset();
    Object.assign(availabilityState, {
      ready: true, loading: false, error: "",
      bookedSlots: [], unavailableSlots: [],
      refresh: vi.fn(),
    });
    vi.spyOn(Temporal.Now, "instant").mockReturnValue(
      Temporal.Instant.from(fixedTime),
    );
    vi.spyOn(Temporal.Now, "plainDateISO").mockImplementation((timezone) =>
      Temporal.Now.instant().toZonedDateTimeISO(timezone).toPlainDate(),
    );
  });

  afterEach(() => vi.restoreAllMocks());

  it("renders all required patient and appointment fields", () => {
    render(<AppointmentForm settings={settings} />);
    expect(firstName()).toBeRequired();
    expect(lastName()).toBeRequired();
    expect(mobileNumber()).toBeRequired();
    expect(dateInput()).toBeRequired();
    expect(doctorTrigger()).toBeInTheDocument();
    expect(submitButton()).toBeEnabled();
  });

  it("starts with empty patient and appointment details", () => {
    render(<AppointmentForm settings={settings} />);
    expect(firstName()).toHaveValue("");
    expect(lastName()).toHaveValue("");
    expect(mobileNumber()).toHaveValue("");
    expect(dateInput()).toHaveValue("");
    expect(doctorTrigger()).toHaveTextContent("Choose a doctor");
  });

  it("applies the configured minimum and maximum dates", () => {
    render(<AppointmentForm settings={settings} />);
    expect(dateInput()).toHaveAttribute("min", "2026-12-09");
    expect(dateInput()).toHaveAttribute("max", "2026-12-12");
  });

  it("respects a customized advance booking window", () => {
    render(<AppointmentForm settings={{
      ...settings, maximumAdvanceBookingDays: 7,
    }} />);
    expect(dateInput()).toHaveAttribute("max", "2026-12-16");
  });

  it("does not display time slots before doctor and date selection", () => {
    render(<AppointmentForm settings={settings} />);
    expect(screen.getByText(
      "Select your preferred doctor and date to view time slots.",
    )).toBeInTheDocument();
    expect(screen.queryAllByRole("radio")).toHaveLength(0);
  });

  it("displays morning slots after selecting doctor and future date", async () => {
    const user = userEvent.setup();
    render(<AppointmentForm settings={settings} />);
    await prepareSelection(user);
    expect(screen.getByRole("button", { name: "Morning" }))
      .toHaveAttribute("aria-pressed", "true");
    expect(screen.getAllByRole("radio")).toHaveLength(8);
    expect(screen.getByRole("radio", { name: "10:00 AM" })).toBeInTheDocument();
  });

  it("displays the selected appointment time", async () => {
    const user = userEvent.setup();
    render(<AppointmentForm settings={settings} />);
    await prepareSelection(user);
    const slot = screen.getByRole("radio", { name: "10:15 AM" });
    await user.click(slot);
    expect(slot).toBeChecked();
    expect(screen.getByText("Selected time: 10:15 AM")).toBeInTheDocument();
  });

  it("clears the selected time when the date changes", async () => {
    const user = userEvent.setup();
    render(<AppointmentForm settings={settings} />);
    await prepareSelection(user);
    await chooseSlot(user);
    selectDate("2026-12-11");
    expect(screen.getByRole("radio", { name: "10:15 AM" })).not.toBeChecked();
    expect(screen.getByText("Select your preferred time.")).toBeInTheDocument();
  });

  it("clears the selected time when the session changes", async () => {
    const user = userEvent.setup();
    render(<AppointmentForm settings={settings} />);
    await prepareSelection(user);
    await chooseSlot(user);
    await user.click(screen.getByRole("button", { name: "Afternoon" }));
    expect(screen.getByRole("button", { name: "Afternoon" }))
      .toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("radio", { name: "12:00 PM" })).not.toBeChecked();
    expect(screen.getByText("Select your preferred time.")).toBeInTheDocument();
  });

  it("excludes same-day slots within the minimum lead time", async () => {
    const user = userEvent.setup();
    render(<AppointmentForm settings={settings} />);
    await prepareSelection(user, "2026-12-09");
    expect(screen.queryByRole("radio", { name: "10:15 AM" }))
      .not.toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "10:30 AM" }))
      .toBeInTheDocument();
  });

  it("disables sessions that have no remaining slots", async () => {
    const user = userEvent.setup();
    Temporal.Now.instant.mockReturnValue(
      Temporal.Instant.from("2026-12-09T07:30:00Z"),
    );
    render(<AppointmentForm settings={settings} />);
    await prepareSelection(user, "2026-12-09");
    expect(screen.getByRole("button", { name: "Morning" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Afternoon" }))
      .toHaveAttribute("aria-pressed", "true");
  });

  it("displays a message when no time slots remain", async () => {
    const user = userEvent.setup();
    Temporal.Now.instant.mockReturnValue(
      Temporal.Instant.from("2026-12-09T13:00:00Z"),
    );
    render(<AppointmentForm settings={settings} />);
    await prepareSelection(user, "2026-12-09");
    expect(screen.getByText(/no remaining time slots for this date/i))
      .toBeInTheDocument();
    expect(screen.queryAllByRole("radio")).toHaveLength(0);
  });

  it("warns when a previously selected time expires", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<AppointmentForm settings={settings} />);
    await prepareSelection(user, "2026-12-09");
    await user.click(screen.getByRole("radio", { name: "10:30 AM" }));
    Temporal.Now.instant.mockReturnValue(
      Temporal.Instant.from("2026-12-09T04:31:00Z"),
    );
    rerender(<AppointmentForm settings={settings} />);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Your selected time is no longer available.",
    );
    expect(screen.queryByRole("radio", { name: "10:30 AM" }))
      .not.toBeInTheDocument();
  });

  it("displays the configured hospital timezone", () => {
    render(<AppointmentForm settings={{
      ...settings, timezone: "Asia/Dubai",
    }} />);
    expect(screen.getByText(/preferred time.*Asia\/Dubai/i))
      .toBeInTheDocument();
  });

  it("rejects an empty form without calling the API", async () => {
    const user = userEvent.setup();
    render(<AppointmentForm settings={settings} />);
    await user.click(submitButton());
    expect(firstName()).toHaveAttribute("aria-invalid", "true");
    expect(lastName()).toHaveAttribute("aria-invalid", "true");
    expect(mobileNumber()).toHaveAttribute("aria-invalid", "true");
    expect(doctorTrigger()).toHaveAttribute("aria-invalid", "true");
    expect(dateInput()).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Please correct the highlighted fields before proceeding.",
    );
    expect(submitAppointment).not.toHaveBeenCalled();
  });

  it("clears a field validation error when its value changes", async () => {
    const user = userEvent.setup();
    render(<AppointmentForm settings={settings} />);
    await user.click(submitButton());
    fireEvent.change(firstName(), { target: { value: "Dummy" } });
    expect(firstName()).toHaveAttribute("aria-invalid", "false");
    expect(lastName()).toHaveAttribute("aria-invalid", "true");
  });

  it("rejects invalid patient details without calling the API", async () => {
    const user = userEvent.setup();
    render(<AppointmentForm settings={settings} />);
    await fillValidForm(user);
    fireEvent.change(firstName(), { target: { value: "Dummy123" } });
    await user.click(submitButton());
    expect(firstName()).toHaveAttribute("aria-invalid", "true");
    expect(submitAppointment).not.toHaveBeenCalled();
  });

  it("submits the correct normalized appointment payload", async () => {
    const user = userEvent.setup();
    submitAppointment.mockResolvedValue({ appointmentReference });
    render(<AppointmentForm settings={settings} />);
    await fillValidForm(user);
    await user.click(submitButton());
    expect(submitAppointment).toHaveBeenCalledExactlyOnceWith({
      firstName: "Dummy",
      lastName: "Patient",
      mobileNumber: "9876543210",
      doctorId: doctors[0].id,
      appointmentTime: "2026-12-10T10:15:00+05:30",
    }, expect.any(String));
    expect(await screen.findByText("K7M4-X9P2")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Copy reference" }));
    expect(await navigator.clipboard.readText()).toBe("K7M4-X9P2");
  });

  it("disables form controls while submission is pending", async () => {
    const user = userEvent.setup();
    const pending = deferred();
    submitAppointment.mockReturnValue(pending.promise);
    render(<AppointmentForm settings={settings} />);
    await fillValidForm(user);
    await user.click(submitButton());
    expect(screen.getByRole("button", { name: "Submitting Request..." }))
      .toBeDisabled();
    expect(firstName()).toBeDisabled();
    expect(lastName()).toBeDisabled();
    expect(mobileNumber()).toBeDisabled();
    expect(doctorTrigger()).toBeDisabled();
    expect(dateInput()).toBeDisabled();
    expect(screen.getByRole("radio", { name: "10:15 AM" })).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Submitting your appointment request.",
    );
    await act(async () => pending.resolve({ appointmentReference }));
  });

  it("prevents concurrent appointment submissions", async () => {
    const user = userEvent.setup();
    const pending = deferred();
    submitAppointment.mockReturnValue(pending.promise);
    render(<AppointmentForm settings={settings} />);
    await fillValidForm(user);
    const form = submitButton().closest("form");
    act(() => {
      fireEvent.submit(form);
      fireEvent.submit(form);
      fireEvent.submit(form);
    });
    expect(submitAppointment).toHaveBeenCalledTimes(1);
    await act(async () => pending.resolve({ appointmentReference }));
  });

  it("displays successful submission without confirming the appointment", async () => {
    const user = userEvent.setup();
    submitAppointment.mockResolvedValue({ appointmentReference });
    render(<AppointmentForm settings={settings} />);
    await fillValidForm(user);
    await user.click(submitButton());
    expect(await screen.findByRole("heading", {
      name: "Appointment request submitted successfully",
    })).toBeInTheDocument();
    expect(screen.getByText("K7M4-X9P2")).toBeInTheDocument();
    expect(screen.getByText(/this does not confirm your appointment/i))
      .toBeInTheDocument();
    expect(screen.queryByLabelText(/first name/i)).not.toBeInTheDocument();
  });

  it("resets the form when another appointment is requested", async () => {
    const user = userEvent.setup();
    submitAppointment.mockResolvedValue({ appointmentReference });
    render(<AppointmentForm settings={settings} />);
    await fillValidForm(user);
    await user.click(submitButton());
    await user.click(await screen.findByRole("button", {
      name: "Submit Another Appointment Request",
    }));
    expect(firstName()).toHaveValue("");
    expect(lastName()).toHaveValue("");
    expect(mobileNumber()).toHaveValue("");
    expect(dateInput()).toHaveValue("");
    expect(doctorTrigger()).toHaveTextContent("Choose a doctor");
    expect(screen.queryByText("K7M4-X9P2")).not.toBeInTheDocument();
    expect(screen.queryAllByRole("radio")).toHaveLength(0);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(submitAppointment).toHaveBeenCalledTimes(1);
  });

  it("handles backend rejection and preserves form details", async () => {
    const user = userEvent.setup();
    submitAppointment.mockRejectedValue(new AppointmentApiError("Rejected", 400));
    render(<AppointmentForm settings={settings} />);
    await fillValidForm(user);
    await user.click(submitButton());
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Your appointment request was rejected.",
    );
    expect(firstName()).toHaveValue("Dummy");
    expect(lastName()).toHaveValue("Patient");
    expect(mobileNumber()).toHaveValue("+91 98765 43210");
    expect(dateInput()).toHaveValue("2026-12-10");
    expect(doctorTrigger()).toHaveTextContent(doctors[0].name);
    expect(screen.getByRole("radio", { name: "10:15 AM" })).toBeChecked();
    expect(submitButton()).toBeEnabled();
    expect(submitAppointment).toHaveBeenCalledTimes(1);
  });

  it.each([null, 500, 201])(
    "handles uncertain submission outcome with status %s", async (status) => {
      const user = userEvent.setup();
      submitAppointment.mockRejectedValue(
        new AppointmentApiError("Uncertain outcome", status),
      );
      render(<AppointmentForm settings={settings} />);
      await fillValidForm(user);
      await user.click(submitButton());
      expect(await screen.findByRole("alert")).toHaveTextContent(
        "We could not verify whether your appointment request was received.",
      );
      expect(firstName()).toHaveValue("Dummy");
      expect(lastName()).toHaveValue("Patient");
      expect(firstName()).toBeEnabled();
      expect(submitButton()).toBeEnabled();
      expect(submitAppointment).toHaveBeenCalledTimes(1);
    },
  );

  it("clears the previous rejection message when details change", async () => {
    const user = userEvent.setup();
    submitAppointment.mockRejectedValue(new AppointmentApiError("Rejected", 400));
    render(<AppointmentForm settings={settings} />);
    await fillValidForm(user);
    await user.click(submitButton());
    await screen.findByRole("alert");
    fireEvent.change(firstName(), { target: { value: "Test" } });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("reuses the idempotency key after an uncertain outcome", async () => {
    const user = userEvent.setup();
    submitAppointment
      .mockRejectedValueOnce(new AppointmentApiError("Connection lost"))
      .mockResolvedValueOnce({ appointmentReference });
    render(<AppointmentForm settings={settings} />);
    await fillValidForm(user);
    await user.click(submitButton());
    await screen.findByRole("alert");
    await user.click(submitButton());
    expect(await screen.findByText("K7M4-X9P2")).toBeInTheDocument();
    expect(submitAppointment).toHaveBeenCalledTimes(2);
    expect(submitAppointment.mock.calls[0]).toEqual(
      submitAppointment.mock.calls[1],
    );
  });

  it("disables booked slots and displays their status", async () => {
    availabilityState.bookedSlots = ["10:15"];
    const user = userEvent.setup();
    render(<AppointmentForm settings={settings} />);
    await prepareSelection(user);
    const booked = screen.getByRole("radio", { name: /10:15 AM.*Booked/i });
    expect(booked).toBeDisabled();
    expect(booked.closest("label")).toHaveClass("booked");
    expect(booked).not.toBeChecked();
  });

  it("disables unavailable slots and prioritizes unavailable over booked", async () => {
    availabilityState.bookedSlots = ["10:15"];
    availabilityState.unavailableSlots = ["10:15"];
    const user = userEvent.setup();
    render(<AppointmentForm settings={settings} />);
    await prepareSelection(user);
    const unavailable = screen.getByRole("radio", {
      name: /10:15 AM.*Unavailable/i,
    });
    expect(unavailable).toBeDisabled();
    expect(unavailable.closest("label")).toHaveClass("unavailable");
    expect(unavailable.closest("label")).not.toHaveClass("booked");
  });

  it("does not show slots while availability is unverified", async () => {
    availabilityState.ready = false;
    availabilityState.loading = true;
    const user = userEvent.setup();
    render(<AppointmentForm settings={settings} />);
    await prepareSelection(user);
    expect(screen.queryAllByRole("radio")).toHaveLength(0);
    expect(screen.getByText("Checking appointment availability..."))
      .toBeInTheDocument();
    expect(submitButton()).toBeDisabled();
  });

  it("blocks submission when availability service reports an error", async () => {
    availabilityState.ready = false;
    availabilityState.error = "Unable to retrieve appointment availability.";
    const user = userEvent.setup();
    render(<AppointmentForm settings={settings} />);
    await prepareSelection(user);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Unable to retrieve appointment availability.",
    );
    expect(submitButton()).toBeDisabled();
  });

  it("prevents a blocked selected slot from being submitted", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<AppointmentForm settings={settings} />);
    await fillValidForm(user);
    availabilityState.unavailableSlots = ["10:15"];
    rerender(<AppointmentForm settings={settings} />);
    expect(screen.getByRole("radio", { name: /10:15 AM.*Unavailable/i }))
      .toBeDisabled();
    expect(submitButton()).toBeDisabled();
    expect(submitAppointment).not.toHaveBeenCalled();
  });

  it("preserves the uncertain idempotency key until the user changes details", async () => {
    const user = userEvent.setup();
    submitAppointment.mockRejectedValue(new AppointmentApiError("Network error"));
    vi.spyOn(window, "confirm").mockReturnValue(false);
    render(<AppointmentForm settings={settings} />);
    await fillValidForm(user);
    await user.click(submitButton());
    await screen.findByRole("alert");
    fireEvent.change(firstName(), { target: { value: "Changed" } });
    expect(window.confirm).toHaveBeenCalled();
    expect(firstName()).toHaveValue("Dummy");
    expect(submitButton()).toHaveTextContent("Retry Appointment Request");
  });
});
