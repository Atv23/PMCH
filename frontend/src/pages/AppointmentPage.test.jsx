import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import AppointmentPage from "./AppointmentPage";
import { doctors } from "../test/fixtures/doctors";
import { fetchAppointmentSettings } from "../api/appointmentSettingsApi";

vi.mock("../api/appointmentSettingsApi", () => ({
  fetchAppointmentSettings: vi.fn(),
}));

vi.mock("../components/AppointmentForm", () => ({
  default: ({ settings }) => (
    <div data-testid="appointment-form">
      <span>{settings.timezone}</span>
      <span>{settings.slotIntervalMinutes}</span>
    </div>
  ),
}));

const validSettings = {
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

function renderPage() {
  return render(
    <MemoryRouter>
      <AppointmentPage />
    </MemoryRouter>,
  );
}

describe("Appointment page", () => {
  beforeEach(() => {
    fetchAppointmentSettings.mockReset();
  });
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("displays a loading state while retrieving settings", () => {
    fetchAppointmentSettings.mockImplementation(() => new Promise(() => {}));
    renderPage();
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.queryByTestId("appointment-form")).not.toBeInTheDocument();
  });

  it("renders the appointment form after settings load", async () => {
    fetchAppointmentSettings.mockResolvedValue(validSettings);
    renderPage();
    expect(await screen.findByTestId("appointment-form")).toBeInTheDocument();
    expect(screen.getByText("Asia/Kolkata")).toBeInTheDocument();
    expect(screen.getByText("15")).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("passes customized backend settings to the form", async () => {
    fetchAppointmentSettings.mockResolvedValue({
      ...validSettings, timezone: "Asia/Dubai", slotIntervalMinutes: 30,
    });
    renderPage();
    await screen.findByTestId("appointment-form");
    expect(screen.getByText("Asia/Dubai")).toBeInTheDocument();
    expect(screen.getByText("30")).toBeInTheDocument();
  });

  it("displays an error when settings retrieval fails", async () => {
    fetchAppointmentSettings.mockRejectedValue(new Error("Network failure"));
    renderPage();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Appointment booking is temporarily unavailable.",
    );
    expect(screen.queryByTestId("appointment-form")).not.toBeInTheDocument();
  });

  it("provides a retry button after settings retrieval fails", async () => {
    fetchAppointmentSettings.mockRejectedValue(new Error("Network failure"));
    renderPage();
    expect(await screen.findByRole("button", { name: /try again/i })).toBeEnabled();
  });

  it("loads the appointment form after a successful retry", async () => {
    const user = userEvent.setup();
    fetchAppointmentSettings
      .mockRejectedValueOnce(new Error("Network failure"))
      .mockResolvedValueOnce(validSettings);
    renderPage();
    await user.click(await screen.findByRole("button", { name: /try again/i }));
    expect(await screen.findByTestId("appointment-form")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(fetchAppointmentSettings).toHaveBeenCalledTimes(2);
  });

  it("keeps the form unavailable when retry also fails", async () => {
    const user = userEvent.setup();
    fetchAppointmentSettings.mockRejectedValue(new Error("Network failure"));
    renderPage();
    await user.click(await screen.findByRole("button", { name: /try again/i }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.queryByTestId("appointment-form")).not.toBeInTheDocument();
    expect(fetchAppointmentSettings).toHaveBeenCalledTimes(2);
  });

  it("aborts the settings request when the page unmounts", () => {
    fetchAppointmentSettings.mockImplementation(() => new Promise(() => {}));
    const { unmount } = renderPage();
    const signal = fetchAppointmentSettings.mock.calls[0][0];
    expect(signal.aborted).toBe(false);
    unmount();
    expect(signal.aborted).toBe(true);
  });

  it("links to appointment management without hiding booking", async () => {
    fetchAppointmentSettings.mockResolvedValue(validSettings);
    renderPage();
    expect(screen.getByRole("link", { name: /manage appointment/i }))
      .toHaveAttribute("href", "/appointment/manage");
    expect(await screen.findByTestId("appointment-form")).toBeInTheDocument();
  });
});
