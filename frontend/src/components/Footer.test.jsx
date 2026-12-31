import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { it, expect } from "vitest";
import { hospital } from "../config/hospital";
import Footer from "./Footer";

it("links to patient services and specialities from inner routes without staff access", () => {
  render(<MemoryRouter initialEntries={["/staff"]}><Footer /></MemoryRouter>);
  for (const [name, url] of Object.entries({
    "Book Appointment": "/appointment",
    "Manage Appointment": "/appointment/manage",
    "Contact Us": "/#contact",
    "Mother Care": "/specialities/mother-care",
    "Child Care": "/specialities/child-care",
    Careers: "/careers",
  })) {
    expect(screen.getByRole("link", { name })).toHaveAttribute("href", url);
  }
  expect(screen.queryByText(/Staff Login/i)).toBeNull();
  expect(screen.queryByRole("link", { name: /Orthopaedics|Updates/ })).toBeNull();
});

it("uses configured contact details", () => {
  render(<MemoryRouter><Footer /></MemoryRouter>);
  const { phone, telephone, address, email } = hospital.contact;
  expect(screen.getByText(address)).toBeVisible();
  expect(screen.getByText(email)).toHaveAttribute("href", "mailto:" + email);
  expect(screen.getByText("+91 " + phone)).toHaveAttribute("href", "tel:+91" + phone);
  expect(screen.getByText(telephone)).toHaveAttribute("href", "tel:+91" + telephone.slice(1).replace(/\D/g, ""));
});
