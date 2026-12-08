import { describe, it, expect, beforeEach } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HouseholdName } from "./HouseholdName";
import { useHousehold } from "@/hooks/useHousehold";
import { listMyHouseholds, setDefaultHousehold } from "@/lib/api/households.api";
import type { Household } from "@/types/household-types";

const push = jest.fn();
const refresh = jest.fn();
let pathname = "/courses/list-1";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push, refresh }),
  usePathname: () => pathname,
}));
jest.mock("@/hooks/useHousehold", () => ({ useHousehold: jest.fn() }));
jest.mock("@/lib/api/households.api", () => ({
  listMyHouseholds: jest.fn(),
  setDefaultHousehold: jest.fn(),
}));

const mockedUseHousehold = useHousehold as jest.MockedFunction<typeof useHousehold>;
const mockedList = listMyHouseholds as jest.MockedFunction<typeof listMyHouseholds>;
const mockedSetDefault = setDefaultHousehold as jest.MockedFunction<typeof setDefaultHousehold>;

const make = (id: string, name: string, extra: Partial<Household> = {}): Household => ({
  id,
  name,
  role: "member",
  status: "active",
  memberCount: 2,
  isDefault: false,
  createdAt: "2026-01-01T00:00:00.000Z",
  ...extra,
});

const home = make("h1", "Chez nous", { isDefault: true });
const coloc = make("h2", "Coloc Paris");
const pending = make("h3", "En attente", { status: "pending" });

describe("HouseholdName", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    pathname = "/courses/list-1";
    mockedUseHousehold.mockReturnValue(home);
    mockedList.mockResolvedValue([home, coloc, pending]);
    mockedSetDefault.mockResolvedValue(null);
  });

  it("lists only the active households, current one marked", async () => {
    const user = userEvent.setup();
    render(<HouseholdName />);

    await user.click(screen.getByRole("button", { name: /Changer de foyer/ }));

    expect(await screen.findByRole("button", { name: "Coloc Paris" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Chez nous" }).getAttribute("aria-current")).toBe("true");
    expect(screen.queryByText("En attente")).toBeNull();
  });

  it("switches household and goes back to the section root", async () => {
    const user = userEvent.setup();
    render(<HouseholdName />);

    await user.click(screen.getByRole("button", { name: /Changer de foyer/ }));
    await user.click(await screen.findByRole("button", { name: "Coloc Paris" }));

    expect(mockedSetDefault).toHaveBeenCalledWith("h2");
    expect(push).toHaveBeenCalledWith("/courses");
    expect(refresh).toHaveBeenCalled();
  });

  it("does nothing when picking the current household", async () => {
    const user = userEvent.setup();
    render(<HouseholdName />);

    await user.click(screen.getByRole("button", { name: /Changer de foyer/ }));
    await user.click(await screen.findByRole("button", { name: "Chez nous" }));

    expect(mockedSetDefault).not.toHaveBeenCalled();
  });

  it("shows an error when switching fails", async () => {
    const user = userEvent.setup();
    mockedSetDefault.mockRejectedValue(new TypeError("Failed to fetch"));
    render(<HouseholdName />);

    await user.click(screen.getByRole("button", { name: /Changer de foyer/ }));
    await user.click(await screen.findByRole("button", { name: "Coloc Paris" }));

    expect((await screen.findByRole("alert")).textContent).toBe("Impossible de joindre le serveur.");
    expect(refresh).not.toHaveBeenCalled();
  });
});
