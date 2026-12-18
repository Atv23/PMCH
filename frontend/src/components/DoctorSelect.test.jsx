import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import DoctorSelect from "./DoctorSelect";
import { doctors } from "../test/fixtures/doctors";

function TestDoctorSelect({ initialValue = "", onChange = () => {}, error }) {
  const [value, setValue] = useState(initialValue);
  function handleChange(event) {
    setValue(event.target.value);
    onChange(event);
  }
  return (
    <>
      <label id="doctor-label" htmlFor="doctorId">Select doctor *</label>
      <DoctorSelect
        doctors={doctors}
        value={value}
        onChange={handleChange}
        error={error}
      />
      {error && <p id="doctorId-error">{error}</p>}
    </>
  );
}

function getTrigger() {
  return screen.getByRole("button", { name: /^select doctor/i });
}

function getDoctorOption(doctor) {
  const group = screen.getByRole("group", { name: /select doctor/i });
  return within(group).getByRole("button", {
    name: (name) => name.includes(doctor.name) &&
      name.includes(doctor.specialization),
  });
}

describe("Doctor selection component", () => {
  it("displays the default doctor selection placeholder", () => {
    render(<TestDoctorSelect />);
    expect(getTrigger()).toHaveTextContent("Choose a doctor");
  });

  it("keeps the doctor options closed initially", () => {
    render(<TestDoctorSelect />);
    expect(getTrigger()).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("group", { name: /select doctor/i }))
      .not.toBeInTheDocument();
  });

  it("opens the doctor options when clicked", async () => {
    const user = userEvent.setup();
    render(<TestDoctorSelect />);
    await user.click(getTrigger());
    expect(getTrigger()).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("group", { name: /select doctor/i })).toBeVisible();
  });

  it("displays all configured doctors and specializations", async () => {
    const user = userEvent.setup();
    render(<TestDoctorSelect />);
    await user.click(getTrigger());
    for (const doctor of doctors) {
      expect(getDoctorOption(doctor)).toBeVisible();
      expect(getDoctorOption(doctor)).toHaveTextContent(doctor.specialization);
    }
  });

  it("closes the options when the trigger is clicked again", async () => {
    const user = userEvent.setup();
    render(<TestDoctorSelect />);
    await user.click(getTrigger());
    await user.click(getTrigger());
    expect(getTrigger()).toHaveAttribute("aria-expanded", "false");
  });

  it("returns the correct doctor ID when selected", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TestDoctorSelect onChange={onChange} />);
    await user.click(getTrigger());
    await user.click(getDoctorOption(doctors[0]));
    expect(onChange).toHaveBeenCalledExactlyOnceWith({
      target: { name: "doctorId", value: doctors[0].id },
    });
  });

  it("displays the selected doctor and specialization", async () => {
    const user = userEvent.setup();
    render(<TestDoctorSelect />);
    await user.click(getTrigger());
    await user.click(getDoctorOption(doctors[0]));
    expect(getTrigger()).toHaveTextContent(doctors[0].name);
    expect(getTrigger()).toHaveTextContent(doctors[0].specialization);
  });

  it("closes the options after selecting a doctor", async () => {
    const user = userEvent.setup();
    render(<TestDoctorSelect />);
    await user.click(getTrigger());
    await user.click(getDoctorOption(doctors[0]));
    expect(getTrigger()).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("group", { name: /select doctor/i }))
      .not.toBeInTheDocument();
  });

  it("restores focus to the trigger after selection", async () => {
    const user = userEvent.setup();
    render(<TestDoctorSelect />);
    await user.click(getTrigger());
    await user.click(getDoctorOption(doctors[0]));
    expect(getTrigger()).toHaveFocus();
  });

  it("identifies the currently selected doctor", async () => {
    const user = userEvent.setup();
    render(<TestDoctorSelect initialValue={doctors[0].id} />);
    await user.click(getTrigger());
    expect(getDoctorOption(doctors[0]))
      .toHaveAttribute("aria-pressed", "true");
    expect(getDoctorOption(doctors[1]))
      .toHaveAttribute("aria-pressed", "false");
  });

  it("allows the selected doctor to be changed", async () => {
    const user = userEvent.setup();
    render(<TestDoctorSelect initialValue={doctors[0].id} />);
    await user.click(getTrigger());
    await user.click(getDoctorOption(doctors[1]));
    expect(getTrigger()).toHaveTextContent(doctors[1].name);
  });

  it("opens the options using the keyboard", async () => {
    const user = userEvent.setup();
    render(<TestDoctorSelect />);
    await user.tab();
    expect(getTrigger()).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(getTrigger()).toHaveAttribute("aria-expanded", "true");
  });

  it("allows doctor selection using the keyboard", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TestDoctorSelect onChange={onChange} />);
    await user.tab();
    await user.keyboard("{Enter}");
    await user.tab();
    expect(getDoctorOption(doctors[0])).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(onChange).toHaveBeenCalledExactlyOnceWith({
      target: { name: "doctorId", value: doctors[0].id },
    });
    expect(getTrigger()).toHaveFocus();
  });

  it("closes the options and restores focus on Escape", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TestDoctorSelect onChange={onChange} />);
    await user.tab();
    await user.keyboard("{Enter}");
    await user.tab();
    await user.keyboard("{Escape}");
    expect(getTrigger()).toHaveAttribute("aria-expanded", "false");
    expect(getTrigger()).toHaveFocus();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("exposes validation errors through accessibility attributes", () => {
    render(<TestDoctorSelect error="Please select a doctor." />);
    expect(getTrigger()).toHaveAttribute("aria-invalid", "true");
    expect(getTrigger()).toHaveAttribute("aria-describedby", "doctorId-error");
    expect(getTrigger()).toHaveAccessibleDescription("Please select a doctor.");
  });

  it("does not expose error attributes when validation passes", () => {
    render(<TestDoctorSelect />);
    expect(getTrigger()).toHaveAttribute("aria-invalid", "false");
    expect(getTrigger()).not.toHaveAttribute("aria-describedby");
  });

  it("uses the hospital-approved doctor catalogue", async () => {
    const user = userEvent.setup();
    render(<TestDoctorSelect />);
    await user.click(getTrigger());
    expect(getDoctorOption(doctors[0])).toHaveTextContent("Dr. Pragya Pandey");
    expect(getDoctorOption(doctors[1])).toHaveTextContent("Dr. Madhukar Pandey");
  });
});
