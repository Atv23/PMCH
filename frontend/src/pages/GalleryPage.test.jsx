import { MemoryRouter } from "react-router-dom";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { LanguageContext } from "../i18n/useLanguage";
import { translate } from "../i18n/translations";
import GalleryPage from "./GalleryPage";

function page(language) {
  return (
    <LanguageContext.Provider value={{ language, t: (key, values) => translate(language, key, values) }}>
      <MemoryRouter><GalleryPage /></MemoryRouter>
    </LanguageContext.Provider>
  );
}

it("keeps both filters across languages and resets empty results", async () => {
  const user = userEvent.setup();
  const { rerender } = render(page("en"));
  await user.click(screen.getByRole("button", { name: "Videos" }));
  expect(screen.getAllByText("Video placeholder")).toHaveLength(2);
  await user.click(screen.getByRole("button", { name: "Events" }));
  rerender(page("hi"));
  expect(screen.getByRole("button", { name: "वीडियो", pressed: true })).toBeVisible();
  expect(screen.getByText("कार्यक्रम की झलकियाँ")).toBeVisible();
  await user.click(screen.getByRole("button", { name: "टीम" }));
  await user.click(screen.getByText("फ़िल्टर हटाएँ"));
  expect(screen.getByText("रिसेप्शन")).toBeVisible();
  expect(screen.getByRole("button", { name: "सभी माध्यम", pressed: true })).toBeVisible();
});

it("cycles only through filtered items and closes the enlarged viewer", async () => {
  const user = userEvent.setup();
  render(page("en"));
  const dialog = document.querySelector("dialog");
  // jsdom has no native modal methods.
  dialog.showModal = () => { dialog.open = true; };
  dialog.close = () => { dialog.open = false; };
  await user.click(screen.getByRole("button", { name: "Facilities" }));
  await user.click(screen.getByRole("link", { name: /Patient room/ }));
  await user.click(screen.getByRole("button", { name: "Photo 1" }));
  const viewer = within(screen.getByRole("dialog"));
  await user.click(viewer.getByRole("button", { name: "Previous item" }));
  expect(viewer.getByText("Patient room · Photo 3")).toBeVisible();
  await user.keyboard("{ArrowRight}");
  expect(viewer.getByText("Patient room · Photo 1")).toBeVisible();
  await user.click(viewer.getByRole("button", { name: "Close" }));
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("opens six exterior photos and preserves the category on return", async () => {
  const user = userEvent.setup();
  render(page("en"));
  await user.click(screen.getByRole("button", { name: "Premises" }));
  await user.click(screen.getByRole("link", { name: /Hospital exterior.*6 photos/ }));
  expect(screen.getAllByRole("button", { name: /^Photo / })).toHaveLength(6);
  await user.click(screen.getByRole("link", { name: /Back to gallery/ }));
  expect(screen.getByRole("button", { name: "Premises" })).toHaveAttribute("aria-pressed", "true");
});
