import { describe, it, expect, beforeEach } from "@jest/globals";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CoursesPage from "./page";
import { useHousehold } from "@/hooks/useHousehold";
import {
  listShoppingLists,
  createShoppingList,
  renameShoppingList,
} from "@/lib/api/shopping-lists.api";
import { listShoppingItems } from "@/lib/api/shopping-items.api";
import type { ShoppingList } from "@/types/shopping-list-types";
import type { Household } from "@/types/household-types";

jest.mock("@/hooks/useHousehold", () => ({
  useHousehold: jest.fn(),
}));
jest.mock("@/lib/api/shopping-lists.api", () => ({
  listShoppingLists: jest.fn(),
  createShoppingList: jest.fn(),
  renameShoppingList: jest.fn(),
  deleteShoppingList: jest.fn(),
}));
jest.mock("@/lib/api/shopping-items.api", () => ({
  listShoppingItems: jest.fn(),
  toggleShoppingItemChecked: jest.fn(),
}));

const mockedUseHousehold = useHousehold as jest.MockedFunction<typeof useHousehold>;
const mockedListShoppingLists = listShoppingLists as jest.MockedFunction<typeof listShoppingLists>;
const mockedCreateShoppingList = createShoppingList as jest.MockedFunction<typeof createShoppingList>;
const mockedRenameShoppingList = renameShoppingList as jest.MockedFunction<typeof renameShoppingList>;
const mockedListShoppingItems = listShoppingItems as jest.MockedFunction<typeof listShoppingItems>;

const household: Household = {
  id: "household-1",
  name: "Chez nous",
  role: "admin",
  status: "active",
  memberCount: 2,
  isDefault: true,
  createdAt: "2026-01-01T00:00:00.000Z",
};

describe("CoursesPage", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockedUseHousehold.mockReturnValue(household);
    mockedListShoppingItems.mockResolvedValue([]);
  });

  it("garde le texte saisi et laisse la modale ouverte quand la création échoue", async () => {
    const user = userEvent.setup();
    mockedListShoppingLists.mockResolvedValue([]);
    mockedCreateShoppingList.mockRejectedValue(new Error("Erreur réseau"));

    render(<CoursesPage />);

    await screen.findByText("Aucune liste de courses");

    await user.click(screen.getByRole("button", { name: /nouvelle liste/i }));
    const input = screen.getByLabelText("Nom de la liste");
    await user.type(input, "Courses de Noël");
    await user.click(screen.getByRole("button", { name: /créer/i }));

    await screen.findByRole("alert");

    expect(screen.getByLabelText("Nom de la liste")).toHaveValue("Courses de Noël");
    expect(mockedCreateShoppingList).toHaveBeenCalledTimes(1);
  });

  it("vide le champ et ferme la modale quand la création réussit", async () => {
    const user = userEvent.setup();
    const created: ShoppingList = {
      id: "list-1",
      householdId: "household-1",
      name: "Courses de Noël",
      choreId: null,
    };
    mockedListShoppingLists
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([created]);
    mockedCreateShoppingList.mockResolvedValue(created);

    render(<CoursesPage />);

    await screen.findByText("Aucune liste de courses");

    await user.click(screen.getByRole("button", { name: /nouvelle liste/i }));
    await user.type(screen.getByLabelText("Nom de la liste"), "Courses de Noël");
    await user.click(screen.getByRole("button", { name: /créer/i }));

    await waitFor(() =>
      expect(screen.queryByLabelText("Nom de la liste")).not.toBeInTheDocument(),
    );
  });

  it("garde le texte saisi quand le renommage d'une liste échoue", async () => {
    const user = userEvent.setup();
    const list: ShoppingList = {
      id: "list-1",
      householdId: "household-1",
      name: "Courses",
      choreId: null,
    };
    mockedListShoppingLists.mockResolvedValue([list]);
    mockedRenameShoppingList.mockRejectedValue(new Error("Erreur réseau"));

    render(<CoursesPage />);

    await screen.findByText("Courses");

    await user.click(screen.getByRole("button", { name: /renommer/i }));
    const input = screen.getByLabelText("Renommer la liste");
    await user.clear(input);
    await user.type(input, "Courses du mois");
    await user.click(screen.getByRole("button", { name: /^ok$/i }));

    await screen.findByRole("alert");

    expect(screen.getByLabelText("Renommer la liste")).toHaveValue("Courses du mois");
  });

  it("ferme la modale de création avec la touche Échap", async () => {
    const user = userEvent.setup();
    mockedListShoppingLists.mockResolvedValue([]);

    render(<CoursesPage />);

    await screen.findByText("Aucune liste de courses");

    await user.click(screen.getByRole("button", { name: /nouvelle liste/i }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("affiche les listes en lecture seule pour un invité", async () => {
    mockedUseHousehold.mockReturnValue({ ...household, role: "guest" });
    mockedListShoppingLists.mockResolvedValue([
      { id: "list-1", householdId: "household-1", name: "Courses", choreId: null },
    ]);
    mockedListShoppingItems.mockResolvedValue([
      {
        id: "item-1",
        shoppingListId: "list-1",
        name: "Lait",
        quantity: null,
        isChecked: false,
        recipeIngredientId: null,
      },
    ]);

    render(<CoursesPage />);

    await screen.findByText("Courses");
    expect(screen.getByText("Mode invité")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /nouvelle liste/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /renommer/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /supprimer/i })).not.toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Lait" })).toBeDisabled();
  });
});
