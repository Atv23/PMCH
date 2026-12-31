import { hospital } from "../config/hospital";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { expect, it } from "vitest";
import { LanguageContext } from "../i18n/useLanguage";
import { translate } from "../i18n/translations";
import FacilitiesPage from "./FacilitiesPage";

function page(language) {
  return (
    <MemoryRouter>
      <LanguageContext.Provider value={{ language, t: (key, values) => translate(language, key, values) }}>
        <FacilitiesPage />
      </LanguageContext.Provider>
    </MemoryRouter>
  );
}

it("shows 23 facilities and keeps filters and expanded cards across languages", async () => {
  const user = userEvent.setup();
  const { rerender } = render(page("en"));
  expect(screen.getAllByRole("article")).toHaveLength(23);
  await user.click(screen.getByRole("button", { name: "Patient services" }));
  expect(screen.getAllByRole("article")).toHaveLength(4);
  await user.click(screen.getByLabelText(/How to book · Online appointment booking/));
  expect(screen.getByRole("link")).toHaveAttribute("href", "/appointment");
  rerender(page("hi"));
  expect(screen.getAllByRole("article")).toHaveLength(4);
  expect(screen.getByText("डॉक्टर चुनें और उपलब्ध समय देखें।")).toBeVisible();
});

it("supports bilingual search, punctuation and clearing empty results", async () => {
  const user = userEvent.setup();
  render(page("hi"));
  const search = screen.getByRole("searchbox");
  await user.type(search, "xray");
  expect(screen.getByText("एक्स-रे")).toBeVisible();
  await user.type(search, "xyz");
  expect(screen.queryByRole("article")).toBeNull();
  await user.click(screen.getByText("फ़िल्टर हटाएँ"));
  expect(screen.getAllByRole("article")).toHaveLength(23);
  await user.type(search, "पार्किंग");
  expect(screen.getAllByRole("article")).toHaveLength(1);
});

it("shows confirmed facilities and routes ambulance enquiries through reception", () => {
  render(page("en"));
  expect(screen.getByText("Level III")).toBeVisible();
  expect(screen.getByText("Open 24/7")).toBeVisible();
  expect(screen.getByText("VELYS")).toBeVisible();
  expect(screen.getByRole("link", { name: /Call reception/ }))
    .toHaveAttribute("href", "tel:+91" + hospital.contact.phone);
  expect(screen.queryByText("Sample illustration")).toBeNull();
});
