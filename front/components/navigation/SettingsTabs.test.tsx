import { describe, it, expect, beforeEach } from "@jest/globals";
import { render, screen, waitFor } from "@testing-library/react";
import { SettingsTabs } from "./SettingsTabs";
import { useHousehold } from "@/hooks/useHousehold";
import { listMyHouseholds } from "@/lib/api/households.api";
import type { Household } from "@/types/household-types";

jest.mock("@/hooks/useHousehold", () => ({ useHousehold: jest.fn() }));
jest.mock("@/lib/api/households.api", () => ({ listMyHouseholds: jest.fn() }));

const mockedUseHousehold = useHousehold as jest.MockedFunction<typeof useHousehold>;
const mockedList = listMyHouseholds as jest.MockedFunction<typeof listMyHouseholds>;

const make = (id: string, extra: Partial<Household> = {}): Household => ({
  id,
  name: id,
  role: "member",
  status: "active",
  memberCount: 2,
  isDefault: false,
  createdAt: "2026-01-01T00:00:00.000Z",
  ...extra,
});

describe("SettingsTabs", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("hides the Foyer tab for someone who is admin nowhere", async () => {
    mockedUseHousehold.mockReturnValue(make("h1", { isDefault: true }));
    mockedList.mockResolvedValue([make("h1", { isDefault: true }), make("h2", { role: "guest" })]);

    render(<SettingsTabs active="profil" />);

    await waitFor(() => expect(mockedList).toHaveBeenCalled());
    expect(screen.getByRole("link", { name: "Sécurité" })).toBeTruthy();
    expect(screen.queryByText("Foyer")).toBeNull();
  });

  it("shows the Foyer tab when the user is admin of another household", async () => {
    mockedUseHousehold.mockReturnValue(make("h1", { isDefault: true }));
    mockedList.mockResolvedValue([make("h1", { isDefault: true }), make("h2", { role: "admin" })]);

    render(<SettingsTabs active="securite" />);

    expect(await screen.findByRole("link", { name: "Foyer" })).toBeTruthy();
  });

  it("does not count a household where the admin request is still pending", async () => {
    mockedUseHousehold.mockReturnValue(make("h1"));
    mockedList.mockResolvedValue([make("h1"), make("h2", { role: "admin", status: "pending" })]);

    render(<SettingsTabs active="profil" />);

    await waitFor(() => expect(mockedList).toHaveBeenCalled());
    expect(screen.queryByText("Foyer")).toBeNull();
  });

  it("marks the current tab", () => {
    mockedUseHousehold.mockReturnValue(make("h1", { role: "admin" }));

    render(<SettingsTabs active="foyer" />);

    expect(screen.getByText("Foyer").getAttribute("aria-current")).toBe("page");
    expect(mockedList).not.toHaveBeenCalled();
  });
});
