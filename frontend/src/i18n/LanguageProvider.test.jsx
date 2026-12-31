import { afterEach, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { LanguageProvider } from "./LanguageProvider";
import { useLanguage } from "./useLanguage";
import { translate } from "./translations";
import en from "./en";
import hi from "./hi";

function Sample() {
  const { language, setLanguage, t } = useLanguage();
  return (
    <>
      <input aria-label="Draft" />
      <button onClick={() => setLanguage(language === "en" ? "hi" : "en")}>
        {t("navigation.about")}
      </button>
      <button onClick={() => setLanguage("invalid")}>Invalid</button>
    </>
  );
}

function mount() {
  return render(<LanguageProvider><Sample /></LanguageProvider>);
}

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.removeItem("pmcch.language");
});

it("has matching non-empty English and Hindi entries", () => {
  expect(Object.keys(hi).sort()).toEqual(Object.keys(en).sort());
  for (const [key, text] of Object.entries(en)) {
    expect(text).toMatch(/\S/);
    expect(hi[key], key).toMatch(/[ऀ-ॿ]/);
    const fields = value => (value.match(/\{\w+\}/g) ?? []).sort();
    expect(fields(hi[key]), key).toEqual(fields(text));
  }
});

it("switches without remounting fields and restores only the language preference", () => {
  const write = vi.spyOn(Storage.prototype, "setItem");
  const page = mount();
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "draft" } });
  fireEvent.click(screen.getByText("About Us"));
  expect(screen.getByRole("textbox")).toHaveValue("draft");
  expect(write).toHaveBeenCalledExactlyOnceWith("pmcch.language", "hi");
  page.unmount();
  mount();
  fireEvent.click(screen.getByText("हमारे बारे में"));
  expect(screen.getByText("About Us")).toBeInTheDocument();
  expect(localStorage.getItem("pmcch.language")).toBe("en");
});

it("ignores unsupported stored and requested languages", () => {
  localStorage.setItem("pmcch.language", "constructor");
  mount();
  fireEvent.click(screen.getByText("Invalid"));
  expect(screen.getByText("About Us")).toBeInTheDocument();
  expect(localStorage.getItem("pmcch.language")).toBe("constructor");
  expect(translate("unknown", "navigation.about")).toBe("About Us");
  expect(translate("hi", "missing.key")).toBe("missing.key");
});

it("works in memory when storage is unavailable", () => {
  vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
    throw new Error("Storage blocked");
  });
  mount();
  fireEvent.click(screen.getByText("About Us"));
  expect(screen.getByText("हमारे बारे में")).toBeInTheDocument();
});
