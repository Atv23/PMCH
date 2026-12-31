import { LanguageProvider } from "../i18n/LanguageProvider";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import Header from "./Header";
import { fetchStaffAccount } from "../api/staffApi";

vi.mock("../api/staffApi", () => ({
  fetchStaffAccount: vi.fn(),
}));
vi.mock("./StaffAccessModal", () => ({
  default: ({ onAuthorized, onCancel }) => (
    <section aria-label="Preliminary staff verification">
      <button type="button" onClick={onAuthorized}>Authorize dummy staff access</button>
      <button type="button" onClick={onCancel}>Cancel dummy staff access</button>
    </section>
  ),
}));

function Location() {
  const location = useLocation();
  return <div data-testid="current-path">{location.pathname}</div>;
}

function renderHeader() {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <LanguageProvider><Header /></LanguageProvider>
      <Location />
    </MemoryRouter>,
  );
}

describe("Staff header access and routing", () => {
  beforeEach(() => {
    fetchStaffAccount.mockReset();
  });
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("places Staff Login in the navigation", () => {
    renderHeader();
    expect(screen.getByRole("button", { name: /staff login/i }))
      .toBeInTheDocument();
  });

  it("navigates to the staff portal for an already-authenticated account", async () => {
    const user = userEvent.setup();
    fetchStaffAccount.mockResolvedValue({
      username: "doctor", roles: ["DOCTOR"],
    });
    renderHeader();
    await user.click(screen.getByRole("button", { name: /staff login/i }));
    await waitFor(() => {
      expect(screen.getByTestId("current-path")).toHaveTextContent("/staff");
    });
    expect(fetchStaffAccount).toHaveBeenCalledTimes(1);
  });

  it("opens preliminary password verification when staff is not authenticated", async () => {
    const user = userEvent.setup();
    fetchStaffAccount.mockRejectedValue(new Error("Unauthenticated"));
    renderHeader();
    await user.click(screen.getByRole("button", { name: /staff login/i }));
    expect(await screen.findByRole("region", {
      name: "Preliminary staff verification",
    })).toBeInTheDocument();
  });

  it("navigates after successful preliminary verification", async () => {
    const user = userEvent.setup();
    fetchStaffAccount.mockRejectedValue(new Error("Unauthenticated"));
    renderHeader();
    await user.click(screen.getByRole("button", { name: /staff login/i }));
    await user.click(screen.getByRole("button", {
      name: "Authorize dummy staff access",
    }));
    await waitFor(() => {
      expect(screen.getByTestId("current-path")).toHaveTextContent("/staff");
    });
  });

  it("can cancel preliminary verification without navigating", async () => {
    const user = userEvent.setup();
    fetchStaffAccount.mockRejectedValue(new Error("Unauthenticated"));
    renderHeader();
    await user.click(screen.getByRole("button", { name: /staff login/i }));
    await user.click(screen.getByRole("button", {
      name: "Cancel dummy staff access",
    }));
    expect(screen.getByTestId("current-path")).toHaveTextContent("/");
    expect(screen.queryByRole("region", {
      name: "Preliminary staff verification",
    })).not.toBeInTheDocument();
  });

  it("prevents repeated staff account checks while one is pending", async () => {
    const user = userEvent.setup();
    fetchStaffAccount.mockImplementation(() => new Promise(() => {}));
    renderHeader();
    await user.click(screen.getByRole("button", { name: /staff login/i }));
    expect(screen.getByRole("button", { name: /staff login/i })).toBeDisabled();
    expect(fetchStaffAccount).toHaveBeenCalledTimes(1);
  });
});
