"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useHousehold } from "@/hooks/useHousehold";
import { useAuth } from "@/hooks/useAuth";
import { useRealtime } from "@/hooks/useRealtime";
import { listMembers } from "@/lib/api/households.api";
import {
  listMessages,
  sendMessage,
  MESSAGES_NAMESPACE,
  MESSAGE_MAX_LENGTH,
  MESSAGE_HISTORY_MAX,
} from "@/lib/api/messages.api";
import type { ChatMessage } from "@/types/message-types";
import type { HouseholdMember } from "@/types/household-types";
import { frenchError } from "@/lib/errors";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Avatar } from "@/components/ui/avatar/Avatar";
import { BrandLoader } from "@/components/ui/loading/BrandLoader";

function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(
    new Date(iso),
  );
}

export default function ChatPage() {
  const household = useHousehold();
  const auth = useAuth();

  const [members, setMembers] = useState<HouseholdMember[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const [memberList, messageList] = await Promise.all([
        listMembers(household.id),
        listMessages(household.id, { limit: MESSAGE_HISTORY_MAX }),
      ]);
      setMembers(memberList);
      // L'ordre renvoyé par l'API n'est pas garanti ici : on trie côté client
      // pour afficher les messages du plus ancien au plus récent.
      setMessages(
        [...messageList].sort(
          (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
        ),
      );
      setError(null);
      setHasLoaded(true);
    } catch (err) {
      setError(frenchError(err));
    } finally {
      setLoading(false);
    }
  }, [household.id]);

  useEffect(() => {
    (async () => {
      await load();
    })();
  }, [load]);

  const { status } = useRealtime(
    MESSAGES_NAMESPACE,
    household.id,
    {
      newMessage: (data) => {
        const message = data as ChatMessage;
        setMessages((prev) =>
          prev.some((m) => m.id === message.id) ? prev : [...prev, message],
        );
      },
      error: (data) => {
        const payload = data as { message?: string };
        setError(payload?.message ?? "Erreur de connexion au chat");
      },
    },
    { onReconnect: () => void load() },
  );

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  const memberById = useMemo(() => {
    const map = new Map<string, HouseholdMember>();
    for (const member of members) map.set(member.userId, member);
    return map;
  }, [members]);

  async function handleSend(e: FormEvent) {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed) return;
    setSending(true);
    setError(null);
    try {
      await sendMessage(household.id, trimmed);
      setContent("");
    } catch (err) {
      setError(frenchError(err));
    } finally {
      setSending(false);
    }
  }

  async function handleRetry() {
    setLoading(true);
    await load();
  }

  if (loading) {
    return <BrandLoader feature="chat" label="Chargement…" />;
  }

  if (error && !hasLoaded) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-5 py-12 text-center">
        <p role="alert" className="text-[14px] text-danger">
          {error}
        </p>
        <Button onClick={() => void handleRetry()} size="compact">
          Réessayer
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface">
      <main className="mx-auto flex h-screen w-full max-w-[720px] flex-col gap-3 px-5 pb-5 pt-7 lg:px-6 lg:pt-12">
        <div>
          <h1 className="font-display text-[21px] font-extrabold text-ink lg:text-[26px]">
            Chat du foyer
          </h1>
          {status !== "connected" && (
            <p className="mt-1 text-[12px] text-ink-faint">
              {status === "connecting" ? "Connexion…" : "Hors ligne — reconnexion en cours"}
            </p>
          )}
        </div>

        {error && hasLoaded && (
          <p role="alert" className="rounded-[12px] border border-danger-line bg-white px-4 py-3 text-[13px] text-danger">
            {error}
          </p>
        )}

        <Card className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto">
          {messages.length === 0 ? (
            <p className="py-10 text-center text-[14px] text-ink-faint">
              Aucun message pour l&apos;instant. Lancez la conversation !
            </p>
          ) : (
            messages.map((message) => {
              const isMe = message.authorId === auth.id;
              const author = memberById.get(message.authorId);
              return (
                <div
                  key={message.id}
                  className={`flex items-end gap-2 ${isMe ? "flex-row-reverse" : ""}`}
                >
                  <Avatar firstName={author?.firstName ?? ""} isMe={isMe} size={28} />
                  <div
                    className={`max-w-[75%] rounded-[14px] px-3.5 py-2.5 text-[13.5px] ${
                      isMe ? "bg-brand text-white" : "bg-surface-muted text-ink"
                    }`}
                  >
                    {!isMe && (
                      <p className="mb-0.5 text-[11.5px] font-bold text-ink-faint">
                        {author?.firstName ?? "Utilisateur"}
                      </p>
                    )}
                    <p className="whitespace-pre-wrap break-words">{message.content}</p>
                    <p
                      className={`mt-1 text-[10.5px] ${
                        isMe ? "text-white/70" : "text-ink-faint"
                      }`}
                    >
                      {formatTime(message.createdAt)}
                    </p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </Card>

        <form className="flex gap-2" onSubmit={handleSend}>
          <Input
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={MESSAGE_MAX_LENGTH}
            placeholder="Écrire un message…"
            aria-label="Message"
            variant="field"
            className="flex-1"
          />
          <button
            type="submit"
            disabled={sending || content.trim().length === 0}
            className="shrink-0 rounded-[10px] bg-brand px-5 py-2.5 text-[13.5px] font-bold text-white disabled:opacity-50"
          >
            {sending ? "…" : "Envoyer"}
          </button>
        </form>
      </main>
    </div>
  );
}
