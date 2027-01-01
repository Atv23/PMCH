import { MemoryRouter } from "react-router-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { it, expect } from "vitest";
import { branches, hospital } from "../config/hospital";
import { LanguageContext } from "../i18n/useLanguage";
import { translate } from "../i18n/translations";
import BranchPage from "./BranchPage";

it.each(["en", "hi"])("keeps addresses and booking branch-specific in %s", language => {
  const t = (key, values) => translate(language, key, values);
  for (const branch of branches) {
    const { unmount } = render(
      <MemoryRouter initialEntries={["/branches/" + branch.id]}>
        <LanguageContext.Provider value={{ language, t }}>
          <BranchPage branch={branch} />
        </LanguageContext.Provider>
      </MemoryRouter>
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(t(branch.name));
    expect(screen.getByText(t("branch.opd")).closest("details")).toHaveTextContent(t("doctor.madhukar"));
    expect(screen.getByText(t("branch.opd")).closest("details")).toHaveTextContent(t("doctor.pragya"));
    expect(screen.getByText(t("branch.opd")).closest("details")).not.toHaveTextContent(t("hospital.services"));
    const directions = screen.getByText(t("branch.directions")).closest("details");
    const map = directions.querySelector("a");
    expect(map).toHaveAttribute("href", branch.mapUrl);
    expect(screen.queryByText(t("branch.pin"))).toBeNull();
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(t(branch.name));
    expect(screen.getByRole("link", { name: t(branch.name) })).toHaveAttribute("aria-current", "page");
    expect(screen.getByText(t("branch.sample"))).toBeVisible();
    expect(document.querySelector('a[href="/facilities"]')).toBeVisible();
    expect(document.querySelector('a[href="/contact?branch=' + branch.id + '"]')).toBeVisible();
    const booking = document.querySelector('a[href="/appointment"]');
    const address = screen.queryByText(t(hospital.contact.address));
    if (branch.id === "lanka") {
      expect(booking).toBeVisible();
      expect(address).toBeVisible();
    } else {
      expect(booking).toBeNull();
      expect(address).toBeNull();
      expect(screen.getByText(t(branch.address))).toBeVisible();
      expect(document.querySelector("header a")).toHaveAttribute("href", "tel:+915422669222");
    }
    unmount();
  }
});

it("opens branch photos, wraps with arrow keys and closes", async () => {
  const user = userEvent.setup();
  render(<MemoryRouter><BranchPage branch={branches[1]} /></MemoryRouter>);
  const viewer = document.querySelector("dialog");
  viewer.showModal = () => { viewer.open = true; };
  viewer.close = () => { viewer.open = false; };
  await user.click(screen.getByRole("button", { name: "Photo 1" }));
  const close = screen.getByRole("button", { name: "Close" });
  close.focus();
  await user.keyboard("{ArrowLeft}");
  expect(viewer.querySelector("img")).toHaveAttribute("src", "/gallery/samples/exterior-5.svg");
  await user.click(close);
  expect(viewer.open).toBe(false);
});
