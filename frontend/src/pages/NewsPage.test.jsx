import { MemoryRouter } from "react-router-dom";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { LanguageContext } from "../i18n/useLanguage";
import { translate } from "../i18n/translations";
import NewsPage from "./NewsPage";

function page(language) {
  return (
    <LanguageContext.Provider value={{ language, t: (key, values) => translate(language, key, values) }}>
      <MemoryRouter><NewsPage /></MemoryRouter>
    </LanguageContext.Provider>
  );
}

it("marks every sample and features the latest matching story in both languages", async () => {
  const user = userEvent.setup();
  const { rerender } = render(page("en"));
  expect(screen.getAllByText(/Sample ·/)).toHaveLength(6);
  await user.click(screen.getByRole("button", { name: "Notices" }));
  expect(screen.getAllByRole("article")).toHaveLength(2);
  expect(screen.getAllByRole("heading", { level: 2 })[0]).toHaveTextContent("How to book");
  rerender(page("hi"));
  expect(screen.getByRole("button", { name: "सूचनाएँ", pressed: true })).toBeVisible();
  expect(screen.getByRole("link", { name: "करियर देखें" })).toHaveAttribute("href", "/careers");
  expect(screen.getAllByText(/नमूना ·/)).toHaveLength(2);
  expect(screen.getAllByRole("heading", { level: 2 })[0]).toHaveTextContent("ऑनलाइन");
});

it("opens the selected story and returns to the filtered list", async () => {
  const user = userEvent.setup();
  render(page("en"));
  const modal = document.querySelector("dialog");
  // jsdom lacks native modal methods.
  modal.showModal = () => { modal.open = true; };
  modal.close = () => { modal.open = false; };
  await user.click(screen.getByRole("button", { name: "Services" }));
  await user.click(screen.getByRole("button", { name: /Read more · Laboratory/ }));
  const story = within(screen.getByRole("dialog", { name: "Laboratory visits and reports" }));
  expect(story.getByText(/Check when samples/)).toBeVisible();
  await user.click(story.getByRole("button", { name: "Close" }));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.getAllByRole("article")).toHaveLength(2);
});
