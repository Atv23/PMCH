import { MemoryRouter } from "react-router-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { LanguageContext } from "../i18n/useLanguage";
import { translate } from "../i18n/translations";
import CareersPage from "./CareersPage";

afterEach(() => vi.unstubAllGlobals());

function page(language, showSamples = true) {
  return (
    <LanguageContext.Provider value={{ language, t: key => translate(language, key) }}>
      <MemoryRouter><CareersPage showSamples={showSamples} /></MemoryRouter>
    </LanguageContext.Provider>
  );
}

it("marks sample vacancies and keeps role details open across language changes", async () => {
  const user = userEvent.setup();
  const { rerender } = render(page("en"));
  expect(screen.getByText(/Sample roles only/)).toBeVisible();
  await user.click(screen.getByText("Lab technician"));
  rerender(page("hi"));
  expect(screen.getByText(/जाँच के लिए/)).toBeVisible();
  expect(screen.getByRole("link")).toHaveAttribute("href", "/news");
});

it("previews interest without requiring a CV and accepts an optional PDF", async () => {
  const user = userEvent.setup();
  const { rerender } = render(page("en"));
  await user.click(screen.getByText("Apply for future openings"));
  await user.type(screen.getByLabelText("Role of interest"), "Demo role");
  await user.type(screen.getByLabelText("Name"), "Demo");
  await user.type(screen.getByLabelText("Callback number"), "0000000000");
  await user.click(screen.getByText("Preview my details"));
  expect(screen.getByRole("status")).toHaveTextContent("No CV attached");
  rerender(page("hi"));
  const cv = screen.getByLabelText(/सीवी/, { selector: "input" });
  expect(cv).not.toBeRequired();
  await user.upload(cv, new File(["sample"], "demo.pdf", { type: "application/pdf" }));
  await user.click(screen.getByText("विवरण देखें"));
  expect(screen.getByRole("status")).toHaveTextContent("demo.pdf");
  expect(screen.getByRole("status")).toHaveTextContent("Demo role");
});

it("preselects the opening in one shared application", async () => {
  const user = userEvent.setup();
  const { rerender } = render(page("en"));
  await user.click(screen.getAllByText("Apply")[0]);
  expect(screen.getByLabelText("Role of interest")).toHaveValue("Staff nurse");
  await user.click(screen.getByText("Lab technician"));
  await user.click(screen.getAllByText("Apply")[1]);
  rerender(page("hi"));
  expect(screen.getByLabelText("इच्छित पद")).toHaveValue("लैब तकनीशियन");
  expect(screen.getByLabelText("इच्छित पद")).toHaveAttribute("readonly");
});

it("keeps sample roles out of the public empty state", () => {
  render(page("en", false));
  expect(screen.getByText(/No openings/)).toBeVisible();
  expect(screen.queryByText("Staff nurse")).toBeNull();
  expect(screen.queryByLabelText(/Role of interest/)).toBeNull();
});

it.each([true, false])("sends only after review and preserves a failed application, CV=%s", async withCv => {
  const user = userEvent.setup();
  const send = vi.fn().mockResolvedValueOnce({ status: 502 }).mockResolvedValueOnce({ status: 204 });
  vi.stubGlobal("fetch", send);
  render(page("en"));
  expect(screen.queryByText("How to apply")).toBeNull();
  await user.click(screen.getAllByText("Apply")[0]);
  await user.type(screen.getByLabelText("Name"), "Demo");
  await user.type(screen.getByLabelText("Callback number"), "0000000000");
  if (withCv) {
    await user.upload(screen.getByLabelText(/CV \(/), new File(["%PDF-1.4\n%%EOF"], "demo.pdf", { type: "application/pdf" }));
  }
  await user.click(screen.getByText("Preview my details"));
  expect(send).not.toHaveBeenCalled();
  await user.click(screen.getByText("Send application"));
  expect(screen.getByRole("status")).toHaveTextContent(/confirm delivery/);
  const [url, { body }] = send.mock.calls[0];
  expect(url).toBe("/api/careers/applications");
  expect(body.has("cv")).toBe(withCv);
  expect(body.get("application").type).toBe("application/json");
  expect(screen.getByLabelText("Name")).toHaveValue("Demo");
  await user.click(screen.getByText("Send application"));
  expect(screen.getByRole("status")).toHaveTextContent("Application accepted");
  expect(screen.getByLabelText("Name")).toHaveValue("");
});
