import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { LanguageContext } from "../i18n/useLanguage";
import { translate } from "../i18n/translations";
import DoctorsPage from "./DoctorsPage";

function page(language) {
  return (
    <LanguageContext.Provider value={{ language, t: (key, values) => translate(language, key, values) }}>
      <DoctorsPage />
    </LanguageContext.Provider>
  );
}

it("filters sample cards and keeps the selected speciality in Hindi", async () => {
  const user = userEvent.setup();
  const { rerender } = render(page("en"));
  expect(screen.getAllByRole("article")).toHaveLength(9);
  await user.click(screen.getByRole("button", { name: "Infertility treatment" }));
  expect(screen.getAllByRole("article")).toHaveLength(2);
  rerender(page("hi"));
  expect(screen.getAllByRole("article")).toHaveLength(2);
  expect(within(screen.getAllByRole("article")[0]).getByText("केंद्र")).toBeVisible();
  await user.type(screen.getByRole("searchbox"), "xyz");
  expect(screen.queryAllByRole("article")).toHaveLength(0);
  await user.click(screen.getByText("फ़िल्टर हटाएँ"));
  expect(screen.getAllByRole("article")).toHaveLength(9);
});

it("shows centre on the card and reserves experience for the profile", async () => {
  const user = userEvent.setup();
  render(page("en"));
  await user.type(screen.getByRole("searchbox"), "obstetrics");
  const card = within(screen.getByRole("article"));
  expect(card.getByText("Placeholder")).toBeVisible();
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
  expect(profile.getByText("Experience")).toBeVisible();
  expect(profile.getByText("Book Appointment")).toBeDisabled();
  await user.click(profile.getByRole("button", { name: "Close" }));
  expect(screen.queryByRole("dialog")).toBeNull();
});
