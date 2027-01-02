import { expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LanguageProvider } from "./LanguageProvider";
import { useLanguage } from "./useLanguage";
import StaffAppointmentDashboard from "../components/StaffAppointmentDashboard";
import { fetchStaffAppointments } from "../api/staffApi";

vi.mock("../api/staffApi", () => ({ fetchStaffAppointments: vi.fn() }));

function Switch() {
  const { setLanguage } = useLanguage();
  return <button onClick={() => setLanguage("hi")}>हिन्दी</button>;
}

it("keeps the staff filter and patient data intact while translating statuses", async () => {
  const user = userEvent.setup();
  fetchStaffAppointments.mockResolvedValue([{
    appointmentReference: "0KM4X9P2",
    appointmentTime: "2026-12-10T10:30:00+05:30",
    firstName: "Demo",
    lastName: "Patient",
    doctorName: "Dr. Pragya Pandey",
    status: "CANCELLED",
    patientId: "DEMO-01",
  }]);
  render(
    <LanguageProvider>
      <Switch />
      <StaffAppointmentDashboard settings={{ timezone: "Asia/Kolkata", doctors: [] }} />
    </LanguageProvider>,
  );
  await screen.findByText("DEMO-01");
  expect(screen.getByText("Appointment reference")).toHaveTextContent("0KM4-X9P2");
  await user.selectOptions(screen.getByLabelText("Status"), "CANCELLED");
  await user.click(screen.getByText("हिन्दी"));
  expect(screen.getByLabelText("स्थिति")).toHaveValue("CANCELLED");
  expect(screen.getByText("DEMO-01")).toBeVisible();
  expect(screen.getByText("अपॉइंटमेंट संदर्भ कोड")).toHaveTextContent("0KM4-X9P2");
  expect(screen.getByText("डॉ. प्रज्ञा पांडेय")).toBeVisible();
  expect(screen.getByText("कुल 1 में से 1 अपॉइंटमेंट दिख रहे हैं")).toBeVisible();
  expect(fetchStaffAppointments).toHaveBeenCalledTimes(1);
  localStorage.removeItem("pmcch.language");
});
