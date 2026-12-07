import { describe, it, expect, beforeEach } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import BudgetPage from "./page";
import { useHousehold } from "@/hooks/useHousehold";
import { listBudgetEntries } from "@/lib/api/budget.api";
import { listMembers } from "@/lib/api/households.api";
import type { Household, HouseholdMember } from "@/types/household-types";

jest.mock("@/hooks/useHousehold", () => ({
  useHousehold: jest.fn(),
}));
jest.mock("@/lib/api/budget.api", () => ({
  listBudgetEntries: jest.fn(),
  createBudgetEntry: jest.fn(),
  updateBudgetEntry: jest.fn(),
  deleteBudgetEntry: jest.fn(),
}));
jest.mock("@/lib/api/households.api", () => ({
  listMembers: jest.fn(),
}));

const mockedUseHousehold = useHousehold as jest.MockedFunction<typeof useHousehold>;
const mockedListBudgetEntries = listBudgetEntries as jest.MockedFunction<typeof listBudgetEntries>;
const mockedListMembers = listMembers as jest.MockedFunction<typeof listMembers>;

const household: Household = {
  id: "household-1",
  name: "Chez nous",
  role: "admin",
  status: "active",
  memberCount: 1,
  isDefault: true,
  createdAt: "2026-01-01T00:00:00.000Z",
};

const member: HouseholdMember = {
  userId: "user-1",
  firstName: "Dane",
  lastName: "Moukoko",
  avatarUrl: null,
  role: "admin",
  status: "active",
  joinedAt: "2026-01-01T00:00:00.000Z",
};

describe("BudgetPage", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockedUseHousehold.mockReturnValue(household);
    mockedListBudgetEntries.mockResolvedValue([]);
    mockedListMembers.mockResolvedValue([member]);
  });

  it("ferme la modale d'ajout avec la touche Échap", async () => {
    const user = userEvent.setup();

    render(<BudgetPage />);

    await screen.findByText("Budget");

    await user.click(screen.getByRole("button", { name: /ajouter une dépense/i }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
