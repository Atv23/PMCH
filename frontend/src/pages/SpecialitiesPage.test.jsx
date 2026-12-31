import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { expect, it } from "vitest";
import { LanguageContext } from "../i18n/useLanguage";
import { translate } from "../i18n/translations";
import SpecialitiesPage from "./SpecialitiesPage";

function page(path, language = "en") {
  return (
    <MemoryRouter initialEntries={[path]}>
      <LanguageContext.Provider value={{ language, t: (key, values) => translate(language, key, values) }}>
        <SpecialitiesPage />
      </LanguageContext.Provider>
    </MemoryRouter>
  );
}

it.each([
  ["mother-care", "Gynaecology", 2],
  ["mother-care/infertility", "Infertility treatment", 2],
  ["child-care", "Paediatrics", 3],
  ["orthopaedics", "Joint replacement", 2],
])("shows only sample specialist profiles for %s", (id, field, count) => {
  const path = "/specialities/" + id;
  const { rerender } = render(page(path));
  const section = within(screen.getByRole("region", { name: "Meet Your Specialists" }));
  expect(section.getAllByText("Placeholder")).toHaveLength(count);
  expect(section.getAllByText(field).length).toBeGreaterThan(0);
  expect(section.getAllByRole("button")).toHaveLength(2 * count);
  for (const action of section.getAllByRole("button")) expect(action).toBeDisabled();
  rerender(page(path, "hi"));
  expect(section.getByText("विशेषज्ञ 1")).toBeVisible();
  expect(section.getAllByText("नमूना प्रोफ़ाइल")).toHaveLength(count);
  expect(section.getAllByText("प्रोफ़ाइल देखें")).toHaveLength(count);
});

it("keeps general mother care visible and gives infertility its own route", async () => {
  const user = userEvent.setup();
  render(page("/specialities"));
  expect(screen.getByRole("heading", { name: "Obstetrics" })).toBeVisible();
  expect(screen.getByRole("heading", { name: "Gynaecology" })).toBeVisible();
  expect(screen.getByText("High-risk pregnancy care")).toBeVisible();
  expect(screen.getByText("Menopause care")).toBeVisible();
  const link = screen.getByRole("link", { name: /Explore infertility treatment/ });
  expect(link).toHaveAttribute("href", "/specialities/mother-care/infertility");
  await user.click(link);
  for (const service of [/\(IVF\)/, /\(IUI\)/, /\(ICSI\)/, /Embryo preservation/, /Egg preservation/, /Semen preservation/]) {
    expect(screen.getByText(service)).toBeVisible();
  }
  await user.click(screen.getByRole("link", { name: /Back to Mother Care/ }));
  expect(screen.getByText("Gynaecological surgery")).toBeVisible();
});

it("changes speciality and shows the supplied services", async () => {
  const user = userEvent.setup();
  render(page("/specialities/mother-care"));
  await user.click(screen.getByRole("link", { name: /Child Care/ }));
  expect(screen.getByRole("heading", { name: "Neonatology" })).toBeVisible();
  expect(screen.getByText("Paediatric emergency care")).toBeVisible();
  expect(screen.getByText("Developmental assessments")).toBeVisible();
  await user.click(screen.getByRole("link", { name: /Orthopaedics/ }));
  expect(screen.getByText("Total hip replacement")).toBeVisible();
  expect(screen.getByText("Total knee replacement")).toBeVisible();
  expect(screen.getByText("Robotic treatment")).toBeVisible();
  expect(screen.queryByText("Infertility treatment")).toBeNull();
});

it.each(["mother-care", "child-care", "orthopaedics", "mother-care/infertility"])(
  "preserves the visit guide selection in Hindi on %s", async id => {
    const path = "/specialities/" + id;
    const user = userEvent.setup();
    const { container, rerender } = render(page(path));
    await user.click(screen.getByRole("button", { name: "Next steps" }));
    rerender(page(path, "hi"));
    expect(screen.getByRole("button", { name: "अगला कदम" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("link", { name: /संपर्क करें →/ })).toHaveAttribute("href", "/#contact");
    expect(container.textContent).not.toMatch(/specialities\.|[A-Za-z]{3}/);
  },
);
