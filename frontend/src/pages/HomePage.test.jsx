import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import userEvent from "@testing-library/user-event";
import { it, expect } from "vitest";
import Footer from "../components/Footer";
import HomePage from "./HomePage";

it("offers a single booking action and three speciality cards", () => {
  render(<MemoryRouter><HomePage /></MemoryRouter>);
  expect(screen.getByRole("link", { name: "Book Appointment" })).toHaveAttribute("href", "/appointment");
  expect(screen.queryByText(/Manage Appointment/)).toBeNull();
  const highlights = screen.getByRole("region", { name: "Why Choose Us" });
  expect(within(highlights).getAllByRole("heading", { level: 3 })).toHaveLength(6);
  const section = screen.getByRole("region", { name: "Specialities" });
  expect(within(section).getAllByRole("link").map(link => link.hash))
    .toEqual(["#mother-care", "#child-care", "#orthopaedics"]);
});

it("opens speciality information and retains the contact destination", async () => {
  const user = userEvent.setup();
  render(<MemoryRouter><HomePage /><Footer /></MemoryRouter>);
  await user.click(within(screen.getByRole("region", { name: "Specialities" })).getByRole("link", { name: /Orthopaedics/ }));
  await user.click(within(screen.getByRole("region", { name: "Specialities" })).getByRole("link", { name: "Contact Us" }));
  expect(screen.getByRole("region", { name: "Contact Us" })).toHaveAttribute("id", "contact");
});
