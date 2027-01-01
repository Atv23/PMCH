import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { hospital } from "../config/hospital";
import { LanguageContext } from "../i18n/useLanguage";
import { translate } from "../i18n/translations";
import ContactPage from "./ContactPage";

afterEach(() => vi.unstubAllGlobals());

function page(language) {
  return (
    <MemoryRouter>
      <LanguageContext.Provider value={{ language, t: (key, values) => translate(language, key, values) }}>
        <ContactPage />
      </LanguageContext.Provider>
    </MemoryRouter>
  );
}

it.each(["en", "hi"])("switches the directions pin with the selected branch in %s", async language => {
  const user = userEvent.setup();
  render(page(language));
  const directions = () => screen.getByRole("link", { name: new RegExp(translate(language, "contact.directions")) });
  expect(screen.getByTitle(/Google Maps/)).toHaveAttribute("src",
    `https://www.google.com/maps?cid=3604211522515974665&output=embed&hl=${language}`);
  expect(directions()).toHaveAttribute("href", "https://maps.app.goo.gl/duiT1BAKaCGJLBgf6?g_st=ac");
  await user.click(screen.getByRole("button", { name: translate(language, "Ramnagar") }));
  expect(screen.getByTitle(/Google Maps/)).toHaveAttribute("src",
    `https://www.google.com/maps?cid=13072568253597297495&output=embed&hl=${language}`);
  expect(directions()).toHaveAttribute("href", "https://maps.app.goo.gl/kriJ3JwnHsY5ggtm8?g_st=ac");
});

it("opens Ramnagar from its branch guide", () => {
  render(<MemoryRouter initialEntries={["/contact?branch=ramnagar"]}><ContactPage /></MemoryRouter>);
  expect(screen.getByRole("button", { name: "Ramnagar", pressed: true })).toBeVisible();
  expect(screen.queryByText(hospital.contact.address)).toBeNull();
});

it("uses the configured contact links and copies the Lanka address", async () => {
  const user = userEvent.setup();
  render(page("en"));
  const { phone, telephone, email, address } = hospital.contact;
  expect(screen.getByText("+91 " + phone).closest("a")).toHaveAttribute("href", "tel:+91" + phone);
  expect(screen.getByText(telephone).closest("a")).toHaveAttribute("href", "tel:+91" + telephone.slice(1).replace(/\D/g, ""));
  expect(screen.getByText(email).closest("a")).toHaveAttribute("href", "mailto:" + email);
  expect(screen.getByRole("link", { name: "Book Appointment" })).toHaveAttribute("href", "/appointment");
  await user.click(screen.getByText("Copy address"));
  expect(await navigator.clipboard.readText()).toBe(address);
});

it("keeps Ramnagar selected in Hindi without reusing Lanka information", async () => {
  const user = userEvent.setup();
  const { rerender } = render(page("en"));
  await user.click(screen.getByRole("button", { name: "Ramnagar" }));
  expect(screen.queryByText(hospital.contact.address)).toBeNull();
  expect(screen.getByText("Copy address")).toBeVisible();
  expect(screen.getByText("0542-2669222")).toBeVisible();
  rerender(page("hi"));
  expect(screen.getByRole("button", { name: "रामनगर", pressed: true })).toBeVisible();
  expect(screen.getByRole("link", { name: new RegExp(translate("hi", "contact.directions")) }))
    .toHaveAttribute("href", "https://maps.app.goo.gl/kriJ3JwnHsY5ggtm8?g_st=ac");
  expect(screen.queryByText(translate("hi", hospital.contact.address))).toBeNull();
});

it("requires a callback number and sends an enquiry without email and preserves drafts across forms and languages", async () => {
  const user = userEvent.setup();
  const { rerender } = render(page("en"));
  const send = vi.fn().mockResolvedValue({ status: 204 });
  vi.stubGlobal("fetch", send);
  await user.click(screen.getByText("Send enquiry"));
  expect(screen.getAllByRole("alert")).toHaveLength(4);
  expect(send).not.toHaveBeenCalled();
  await user.type(screen.getByRole("textbox", { name: /Callback/ }), "0000000000");
  await user.type(screen.getByRole("textbox", { name: /^Name/ }), "Demo");
  await user.type(screen.getByRole("textbox", { name: /^Subject/ }), "Parking");
  await user.type(screen.getByRole("textbox", { name: /^Message/ }), "Sample question");
  await user.click(screen.getByRole("button", { name: "Feedback" }));
  rerender(page("hi"));
  await user.click(screen.getByRole("button", { name: "पूछताछ" }));
  expect(screen.getByDisplayValue("Sample question")).toBeVisible();
  await user.click(screen.getByText("पूछताछ भेजें"));
  expect(await screen.findByText(/स्वीकार हो गया/)).toBeVisible();
  expect(send.mock.calls[0][0]).toBe("/api/contact");
  expect(JSON.parse(send.mock.calls[0][1].body)).toEqual({
    kind: "enquiry", name: "Demo", subject: "Parking", phone: "0000000000", message: "Sample question", website: "",
  });
});

it("validates optional contact details and sends anonymous feedback and keeps the draft on failure", async () => {
  const user = userEvent.setup();
  render(page("en"));
  await user.click(screen.getByRole("button", { name: "Feedback" }));
  await user.click(screen.getByRole("radio", { name: "4 out of 5" }));
  await user.selectOptions(screen.getByRole("combobox", { name: /Feedback category/ }), "suggestion");
  await user.type(screen.getByRole("textbox", { name: /Comments/ }), "Demo feedback");
  const send = vi.fn().mockResolvedValueOnce({ status: 429 }).mockResolvedValueOnce({ status: 204 });
  vi.stubGlobal("fetch", send);
  const email = screen.getByRole("textbox", { name: /Email address/ });
  const phone = screen.getByRole("textbox", { name: /Callback/ });
  await user.type(email, "wrong");
  await user.type(phone, "123");
  await user.click(screen.getByText("Send feedback"));
  expect(screen.getAllByRole("alert")).toHaveLength(2);
  await user.clear(email);
  await user.clear(phone);
  await user.click(screen.getByText("Send feedback"));
  expect(await screen.findByText(/Too many requests/)).toBeVisible();
  expect(screen.getByDisplayValue("Demo feedback")).toBeVisible();
  await user.click(screen.getByText("Send feedback"));
  expect(await screen.findByText(/accepted for delivery/)).toBeVisible();
  expect(send).toHaveBeenCalledTimes(2);
  expect(screen.getByRole("textbox", { name: /Comments/ })).toHaveValue("");
});
