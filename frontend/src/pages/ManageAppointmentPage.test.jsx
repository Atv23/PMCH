import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { LanguageContext } from "../i18n/useLanguage";
import { translate } from "../i18n/translations";
import ManageAppointmentPage from "./ManageAppointmentPage";

function page(language) {
  return (
    <MemoryRouter>
      <LanguageContext.Provider value={{ language, t: (key, args) => translate(language, key, args) }}>
        <ManageAppointmentPage />
      </LanguageContext.Provider>
    </MemoryRouter>
  );
}

afterEach(() => vi.unstubAllGlobals());

it("keeps the reference across languages and submits a canonical code without navigation", async () => {
  const user = userEvent.setup();
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 404, json: async () => ({}) }));
  const { rerender } = render(page("en"));
  const field = screen.getByLabelText("Appointment reference");
  await user.click(field);
  await user.paste("12345678-1234-4234-8234-123456789abc");
  expect(field).toHaveValue("");
  expect(screen.getByRole("alert")).toBeVisible();
  expect(fetch).not.toHaveBeenCalled();
  await user.type(field, "k7oi-lxp2");
  rerender(page("hi"));
  expect(screen.getByLabelText("अपॉइंटमेंट संदर्भ कोड")).toHaveValue("k7oi-lxp2");
  await user.click(screen.getByRole("button", { name: translate("hi", "Find Appointment") }));
  expect(await screen.findByRole("alert")).toHaveTextContent("इस संदर्भ कोड से कोई अपॉइंटमेंट अनुरोध नहीं मिला।");
  expect(field).toHaveValue("K701-1XP2");
  expect(fetch).toHaveBeenCalledExactlyOnceWith("/api/appointments/lookup", expect.objectContaining({
    method: "POST", body: JSON.stringify({ appointmentReference: "K7011XP2" }),
  }));
});
