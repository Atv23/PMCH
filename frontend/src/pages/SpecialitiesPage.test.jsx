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
  ["mother-care", "Dr. Pragya Pandey", 1],
  ["mother-care/infertility", "Dr. Pragya Pandey", 1],
  ["child-care", "Dr. Madhukar Pandey", 2],
  ["orthopaedics", "Dr. Amit Jaiswal", 2],
])("shows confirmed specialists for %s", (id, name, count) => {
  const path = "/specialities/" + id;
  const { rerender } = render(page(path));
  const section = within(screen.getByRole("region", { name: "Meet Your Specialists" }));
  expect(section.getByText(name)).toBeVisible();
  expect(section.getAllByText("View Profile")).toHaveLength(count);
  expect(section.queryAllByText("Book Appointment")).toHaveLength(id === "orthopaedics" ? 0 : 1);
  rerender(page(path, "hi"));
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
    expect(screen.getByRole("link", { name: /संपर्क करें →/ })).toHaveAttribute("href", "/contact");
    expect(container.textContent.replaceAll('VELYS', '')).not.toMatch(/specialities\.|[A-Za-z]{3}/);
  },
);

it.each(["en", "hi"])("offers psychiatry by phone at Lanka in %s", async language => {
  const user = userEvent.setup();
  const t = key => translate(language, key);
  const { container } = render(page("/specialities/psychiatry", language));
  for (const key of ["adhd", "autism", "learning", "behaviour", "school", "anxiety", "adolescent", "parents", "sleep", "screens"]) {
    expect(screen.getByText(t("specialities." + key))).toBeVisible();
  }
  expect(screen.getByText(t("doctor.rai"))).toBeVisible();
  expect(screen.getByRole("link", { current: true })).toHaveAttribute("href", "/specialities/psychiatry");
  expect(container.querySelector('a[href="tel:+919452564683"]')).toBeVisible();
  expect(container.querySelector('a[href="/appointment"]')).toBeNull();
  await user.click(screen.getByRole("button", { name: t("specialities.options") }));
  expect(screen.getByText(t("specialities.psychiatry.optionsText"))).toBeVisible();
  expect(container.textContent).not.toContain("specialities.");
});

it("draws a distinct icon for each speciality tab", () => {
  const { container } = render(page("/specialities"));
  const paths = Array.from(container.querySelectorAll(".speciality-tabs svg path"), el => el.getAttribute("d"));
  expect(paths).toHaveLength(4);
  for (const path of paths) expect(path).toMatch(/^M/);
  expect(new Set(paths).size).toBe(4);
});

it.each(["en", "hi"])("lists the additional gynaecology services in %s", language => {
  render(page("/specialities/mother-care", language));
  for (const key of ["endometriosis", "laparoscopy"]) {
    expect(screen.getByText(translate(language, "specialities." + key))).toBeVisible();
  }
});
