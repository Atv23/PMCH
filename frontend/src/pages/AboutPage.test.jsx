import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import AboutPage from "./AboutPage";
import { LanguageContext } from "../i18n/useLanguage";
import { translate } from "../i18n/translations";

function page(language) {
  return (
    <LanguageContext.Provider value={{ language, t: (key, values) => translate(language, key, values) }}>
      <AboutPage />
    </LanguageContext.Provider>
  );
}

it("keeps the introduction and values visible and marks all draft material", () => {
  const { container } = render(page("en"));
  for (const name of ["About Us", "Our Vision", "Our Mission"]) {
    expect(screen.getByRole("heading", { name })).toBeVisible();
  }
  expect(screen.getByText("Hospital exterior")).toBeVisible();
  expect(screen.getByText("Hospital exterior").parentElement).toHaveTextContent("Media placeholder");
  expect(screen.getAllByText("Placeholder")).toHaveLength(7);
  expect(container.querySelectorAll("details")).toHaveLength(6);
  expect(container.querySelector("details[open]")).toBeNull();
});

it("offers five clearly marked gallery previews and bilingual controls", async () => {
  const user = userEvent.setup();
  const { rerender } = render(page("en"));
  await user.click(screen.getByText("Historical & Inauguration Photos"));
  const photos = screen.getAllByRole("button", { name: /Enlarge photo/ });
  expect(photos).toHaveLength(5);
  for (const photo of photos) expect(photo).toHaveTextContent("Media placeholder");
  expect(screen.getByRole("button", { name: "Previous photo" })).toBeDisabled();
  rerender(page("hi"));
  expect(screen.getByRole("button", { name: "चित्र 5 बड़ा करें" })).toBeVisible();
  expect(screen.getByRole("button", { name: "अगला चित्र" })).toBeEnabled();
});

it("supports tab focus and preserves independently expanded sections across languages", async () => {
  const user = userEvent.setup();
  const { container, rerender } = render(page("en"));
  await user.tab();
  expect(screen.getByText("Introduction Video")).toHaveFocus();
  await user.tab();
  expect(screen.getByText("Our Story")).toHaveFocus();
  await user.click(screen.getByText("Our Story"));
  await user.click(screen.getByText("Introduction Video"));
  rerender(page("hi"));
  expect(screen.getByRole("heading", { name: "हमारे बारे में" })).toBeVisible();
  expect(screen.getByText("अस्पताल का परिचय")).toBeVisible();
  expect(container.querySelectorAll("details[open]")).toHaveLength(2);
  expect(container.textContent).not.toMatch(/about\.|Placeholder/);
  await user.click(screen.getByText("परिचय वीडियो"));
  expect(container.querySelectorAll("details[open]")).toHaveLength(1);
});
