import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { LanguageContext } from "../i18n/useLanguage";
import { translate } from "../i18n/translations";
import { MemoryRouter } from "react-router-dom";
import DoctorsPage from "./DoctorsPage";

function page(language) {
  return (
    <LanguageContext.Provider value={{ language, t: (key, values) => translate(language, key, values) }}>
      <MemoryRouter><DoctorsPage /></MemoryRouter>
    </LanguageContext.Provider>
  );
}

it("filters doctor cards and keeps the selected speciality in Hindi", async () => {
  const user = userEvent.setup();
  const { rerender } = render(page("en"));
  expect(screen.getAllByRole("article")).toHaveLength(8);
  expect(screen.getByRole("status").textContent).toBe("Doctors · 8");
  await user.click(screen.getByRole("button", { name: "Infertility treatment" }));
  expect(screen.getAllByRole("article")).toHaveLength(1);
  rerender(page("hi"));
  expect(screen.getByRole("status").textContent).toBe("डॉक्टर · 1");
  expect(screen.getAllByRole("article")).toHaveLength(1);
  expect(within(screen.getAllByRole("article")[0]).getByText("केंद्र")).toBeVisible();
  await user.type(screen.getByRole("searchbox"), "xyz");
  expect(screen.queryAllByRole("article")).toHaveLength(0);
  await user.click(screen.getByText("फ़िल्टर हटाएँ"));
  expect(screen.getAllByRole("article")).toHaveLength(8);
  expect(screen.getByRole("status").textContent).toBe("डॉक्टर · 8");
});

it("shows centre on the card and reserves experience for the profile", async () => {
  const user = userEvent.setup();
  render(page("en"));
  await user.type(screen.getByRole("searchbox"), "obstetrics");
  const card = within(screen.getByRole("article"));
  expect(card.getByText("Dr. Pragya Pandey")).toBeVisible();
  expect(card.getByText("Centre")).toBeVisible();
  expect(card.queryByText("Experience")).toBeNull();
  // jsdom lacks native modal methods. Keep this shim local to this dialog.
  const dialog = document.querySelector("dialog");
  dialog.showModal = () => { dialog.open = true; };
  dialog.close = () => {
    dialog.open = false;
    dialog.dispatchEvent(new Event("close"));
  };
  await user.click(card.getByRole("button", { name: /View Profile/ }));
  const profile = within(screen.getByRole("dialog"));
  expect(profile.getByText("UPMC-59054")).toBeVisible();
  expect(profile.getByText("Book Appointment")).toHaveAttribute("href", "/appointment");
  await user.click(profile.getByRole("button", { name: "Close" }));
  expect(screen.queryByRole("dialog")).toBeNull();
});
it("searches Hindi names while the interface is in English", async () => {
  const user = userEvent.setup();
  render(page("en"));
  await user.type(screen.getByRole("searchbox"), "मधुकर");
  expect(screen.getByText("Dr. Madhukar Pandey")).toBeVisible();
});
