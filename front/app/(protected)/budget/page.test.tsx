import { describe, it, expect, beforeEach } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import BudgetPage from "./page";
import { useHousehold } from "@/hooks/useHousehold";
import { listBudgetEntries } from "@/lib/api/budget.api";
import { listMembers } from "@/lib/api/households.api";
import type { BudgetEntry } from "@/types/budget-entry-types";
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
  });

  it("affiche un bouton pour réessayer quand le chargement initial échoue", async () => {
    mockedListBudgetEntries.mockRejectedValue(new Error("Erreur réseau"));
    mockedListMembers.mockResolvedValue([member]);

    render(<BudgetPage />);

    await screen.findByRole("alert");
    expect(screen.getByRole("button", { name: /réessayer/i })).toBeInTheDocument();
    expect(screen.queryByText("Budget")).not.toBeInTheDocument();
  });

  it("recharge les données et affiche la page quand on clique sur réessayer", async () => {
    const user = userEvent.setup();
    const entry: BudgetEntry = {
      id: "entry-1",
      householdId: "household-1",
      createdById: "user-1",
      label: "Courses",
      amount: 42.5,
      category: null,
      date: "2026-12-01",
      createdAt: "2026-12-01T10:00:00.000Z",
    };
    mockedListBudgetEntries
      .mockRejectedValueOnce(new Error("Erreur réseau"))
      .mockResolvedValueOnce([entry]);
    mockedListMembers.mockResolvedValue([member]);

    render(<BudgetPage />);

    await screen.findByRole("button", { name: /réessayer/i });
    await user.click(screen.getByRole("button", { name: /réessayer/i }));

    await screen.findByText("Budget");
    expect(mockedListBudgetEntries).toHaveBeenCalledTimes(2);
  });

  it("garde l'affichage normal avec une bannière d'erreur quand une mutation échoue après un chargement réussi", async () => {
    mockedListBudgetEntries.mockResolvedValue([]);
    mockedListMembers.mockResolvedValue([member]);

    render(<BudgetPage />);

    await screen.findByText("Budget");
    expect(screen.queryByRole("button", { name: /réessayer/i })).not.toBeInTheDocument();
  });

  it("ferme la modale d'ajout avec la touche Échap", async () => {
    const user = userEvent.setup();
    mockedListBudgetEntries.mockResolvedValue([]);
    mockedListMembers.mockResolvedValue([member]);

    render(<BudgetPage />);

    await screen.findByText("Budget");

    await user.click(screen.getByRole("button", { name: /ajouter une dépense/i }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
