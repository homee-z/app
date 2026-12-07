import { describe, it, expect, beforeEach } from "@jest/globals";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useParams } from "next/navigation";
import ShoppingListDetailPage from "./page";
import { useHousehold } from "@/hooks/useHousehold";
import { getShoppingList } from "@/lib/api/shopping-lists.api";
import {
  listShoppingItems,
  addShoppingItem,
  updateShoppingItem,
} from "@/lib/api/shopping-items.api";
import type { ShoppingList } from "@/types/shopping-list-types";
import type { ShoppingItem } from "@/types/shopping-item-types";
import type { Household } from "@/types/household-types";

jest.mock("next/navigation", () => ({
  useParams: jest.fn(),
}));
jest.mock("@/hooks/useHousehold", () => ({
  useHousehold: jest.fn(),
}));
jest.mock("@/lib/api/shopping-lists.api", () => ({
  getShoppingList: jest.fn(),
}));
jest.mock("@/lib/api/shopping-items.api", () => ({
  listShoppingItems: jest.fn(),
  addShoppingItem: jest.fn(),
  updateShoppingItem: jest.fn(),
  toggleShoppingItemChecked: jest.fn(),
  deleteShoppingItem: jest.fn(),
}));

const mockedUseParams = useParams as jest.MockedFunction<typeof useParams>;
const mockedUseHousehold = useHousehold as jest.MockedFunction<typeof useHousehold>;
const mockedGetShoppingList = getShoppingList as jest.MockedFunction<typeof getShoppingList>;
const mockedListShoppingItems = listShoppingItems as jest.MockedFunction<typeof listShoppingItems>;
const mockedAddShoppingItem = addShoppingItem as jest.MockedFunction<typeof addShoppingItem>;
const mockedUpdateShoppingItem = updateShoppingItem as jest.MockedFunction<typeof updateShoppingItem>;

const household: Household = {
  id: "household-1",
  name: "Chez nous",
  role: "admin",
  status: "active",
  memberCount: 2,
  isDefault: true,
  createdAt: "2026-01-01T00:00:00.000Z",
};

const list: ShoppingList = {
  id: "list-1",
  householdId: "household-1",
  name: "Courses",
  choreId: null,
};

describe("ShoppingListDetailPage", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockedUseParams.mockReturnValue({ id: "list-1" });
    mockedUseHousehold.mockReturnValue(household);
    mockedGetShoppingList.mockResolvedValue(list);
  });

  it("garde le texte saisi et le formulaire ouvert quand l'ajout d'un article échoue", async () => {
    const user = userEvent.setup();
    mockedListShoppingItems.mockResolvedValue([]);
    mockedAddShoppingItem.mockRejectedValue(new Error("Erreur réseau"));

    render(<ShoppingListDetailPage />);

    await screen.findByText("Cette liste est vide");

    await user.type(screen.getByLabelText("Nom de l'item"), "Lait");
    await user.click(screen.getByRole("button", { name: /ajouter un item/i }));

    await screen.findByRole("alert");

    expect(screen.getByLabelText("Nom de l'item")).toHaveValue("Lait");
    expect(mockedAddShoppingItem).toHaveBeenCalledTimes(1);
  });

  it("vide les champs quand l'ajout d'un article réussit", async () => {
    const user = userEvent.setup();
    const created: ShoppingItem = {
      id: "item-1",
      shoppingListId: "list-1",
      name: "Lait",
      quantity: null,
      isChecked: false,
      recipeIngredientId: null,
    };
    mockedListShoppingItems
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([created]);
    mockedAddShoppingItem.mockResolvedValue(created);

    render(<ShoppingListDetailPage />);

    await screen.findByText("Cette liste est vide");

    await user.type(screen.getByLabelText("Nom de l'item"), "Lait");
    await user.click(screen.getByRole("button", { name: /ajouter un item/i }));

    await waitFor(() => expect(screen.getByLabelText("Nom de l'item")).toHaveValue(""));
  });

  it("garde le texte saisi quand la modification d'un article échoue", async () => {
    const user = userEvent.setup();
    const existing: ShoppingItem = {
      id: "item-1",
      shoppingListId: "list-1",
      name: "Lait",
      quantity: "1L",
      isChecked: false,
      recipeIngredientId: null,
    };
    mockedListShoppingItems.mockResolvedValue([existing]);
    mockedUpdateShoppingItem.mockRejectedValue(new Error("Erreur réseau"));

    render(<ShoppingListDetailPage />);

    await screen.findByText("Lait");

    await user.click(screen.getByRole("button", { name: /modifier/i }));
    const nameInput = screen.getByDisplayValue("Lait");
    await user.clear(nameInput);
    await user.type(nameInput, "Lait entier");
    await user.click(screen.getByRole("button", { name: /^ok$/i }));

    await screen.findByRole("alert");

    expect(nameInput).toHaveValue("Lait entier");
  });

  it("affiche la liste en lecture seule pour un invité", async () => {
    mockedUseHousehold.mockReturnValue({ ...household, role: "guest" });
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

    render(<ShoppingListDetailPage />);

    await screen.findByText("Lait");
    expect(screen.getByText("Mode invité")).toBeInTheDocument();
    expect(screen.queryByLabelText("Nom de l'item")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /modifier/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /supprimer/i })).not.toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Cocher Lait" })).toBeDisabled();
  });
});
