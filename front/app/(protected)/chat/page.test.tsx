import { describe, it, expect, beforeEach } from "@jest/globals";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ChatPage from "./page";
import { useHousehold } from "@/hooks/useHousehold";
import { useAuth } from "@/hooks/useAuth";
import { useRealtime } from "@/hooks/useRealtime";
import type { RealtimeHandlers } from "@/lib/realtime";
import { listMembers } from "@/lib/api/households.api";
import { listMessages, sendMessage } from "@/lib/api/messages.api";
import type { HouseholdMember } from "@/types/household-types";
import type { Household } from "@/types/household-types";
import type { User } from "@/types/user.types";

jest.mock("@/hooks/useHousehold", () => ({
  useHousehold: jest.fn(),
}));
jest.mock("@/hooks/useAuth", () => ({
  useAuth: jest.fn(),
}));
jest.mock("@/hooks/useRealtime", () => ({
  useRealtime: jest.fn(),
}));
jest.mock("@/lib/api/households.api", () => ({
  listMembers: jest.fn(),
}));
jest.mock("@/lib/api/messages.api", () => ({
  listMessages: jest.fn(),
  sendMessage: jest.fn(),
  MESSAGES_NAMESPACE: "/messages",
  MESSAGE_MAX_LENGTH: 2000,
  MESSAGE_HISTORY_MAX: 100,
}));

const mockedUseHousehold = useHousehold as jest.MockedFunction<typeof useHousehold>;
const mockedUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;
const mockedUseRealtime = useRealtime as jest.MockedFunction<typeof useRealtime>;
const mockedListMembers = listMembers as jest.MockedFunction<typeof listMembers>;
const mockedListMessages = listMessages as jest.MockedFunction<typeof listMessages>;
const mockedSendMessage = sendMessage as jest.MockedFunction<typeof sendMessage>;

const household: Household = {
  id: "household-1",
  name: "Chez nous",
  role: "admin",
  status: "active",
  memberCount: 2,
  isDefault: true,
  createdAt: "2026-01-01T00:00:00.000Z",
};

const authUser: User = { id: "user-1", firstName: "Dane" };

const members: HouseholdMember[] = [
  {
    userId: "user-1",
    firstName: "Dane",
    lastName: "Moukoko",
    avatarUrl: null,
    role: "admin",
    status: "active",
    joinedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    userId: "user-2",
    firstName: "Lyly",
    lastName: "X",
    avatarUrl: null,
    role: "member",
    status: "active",
    joinedAt: "2026-01-01T00:00:00.000Z",
  },
];

describe("ChatPage", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockedUseHousehold.mockReturnValue(household);
    mockedUseAuth.mockReturnValue(authUser);
    mockedUseRealtime.mockReturnValue({ status: "connected" });
  });

  it("affiche les messages après chargement", async () => {
    mockedListMembers.mockResolvedValue(members);
    mockedListMessages.mockResolvedValue([
      {
        id: "msg-1",
        householdId: "household-1",
        authorId: "user-2",
        content: "Salut",
        createdAt: "2026-12-08T10:00:00.000Z",
      },
    ]);

    render(<ChatPage />);

    expect(screen.getByText("Chargement…")).toBeInTheDocument();

    await screen.findByText("Salut");
    expect(screen.getByText("Lyly")).toBeInTheDocument();
  });

  it("garde le texte saisi quand l'envoi échoue", async () => {
    const user = userEvent.setup();
    mockedListMembers.mockResolvedValue(members);
    mockedListMessages.mockResolvedValue([]);
    mockedSendMessage.mockRejectedValue(new Error("Erreur réseau"));

    render(<ChatPage />);

    await screen.findByText(/Aucun message/i);

    const input = screen.getByLabelText("Message");
    await user.type(input, "Bonjour");
    await user.click(screen.getByRole("button", { name: /envoyer/i }));

    await screen.findByRole("alert");
    expect(screen.getByLabelText("Message")).toHaveValue("Bonjour");
  });

  it("vide le champ quand l'envoi réussit", async () => {
    const user = userEvent.setup();
    mockedListMembers.mockResolvedValue(members);
    mockedListMessages.mockResolvedValue([]);
    mockedSendMessage.mockResolvedValue({
      id: "msg-2",
      householdId: "household-1",
      authorId: "user-1",
      content: "Bonjour",
      createdAt: "2026-12-08T10:05:00.000Z",
    });

    render(<ChatPage />);

    await screen.findByText(/Aucun message/i);

    const input = screen.getByLabelText("Message");
    await user.type(input, "Bonjour");
    await user.click(screen.getByRole("button", { name: /envoyer/i }));

    await waitFor(() => expect(screen.getByLabelText("Message")).toHaveValue(""));
  });

  it("affiche un message reçu en temps réel", async () => {
    let handlers: RealtimeHandlers = {};
    mockedUseRealtime.mockImplementation((_ns, _id, h) => {
      handlers = h;
      return { status: "connected" };
    });
    mockedListMembers.mockResolvedValue(members);
    mockedListMessages.mockResolvedValue([]);

    render(<ChatPage />);

    await screen.findByText(/Aucun message/i);

    act(() => {
      handlers.newMessage?.({
        id: "msg-3",
        householdId: "household-1",
        authorId: "user-2",
        content: "Salut tout le monde",
        createdAt: "2026-12-08T10:10:00.000Z",
      });
    });

    await screen.findByText("Salut tout le monde");
  });

  it("affiche un écran de réessai si le chargement initial échoue, puis recharge au clic", async () => {
    const user = userEvent.setup();
    mockedListMembers.mockRejectedValueOnce(new Error("Erreur réseau"));
    mockedListMessages.mockResolvedValue([]);

    render(<ChatPage />);

    await screen.findByRole("alert");
    expect(screen.getByRole("button", { name: /réessayer/i })).toBeInTheDocument();

    mockedListMembers.mockResolvedValueOnce(members);
    await user.click(screen.getByRole("button", { name: /réessayer/i }));

    await screen.findByText(/Aucun message/i);
  });
});
