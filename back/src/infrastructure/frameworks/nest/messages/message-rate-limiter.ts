export const MESSAGE_RATE_LIMIT = 10;
export const MESSAGE_RATE_WINDOW_MS = 10_000;
export const MESSAGE_RATE_ERROR =
  'Trop de messages envoyés, patiente quelques secondes.';

// Limite par utilisateur (et non par IP) : des colocataires partagent souvent la même connexion.
// En mémoire : suffisant tant que le back tourne sur une seule instance.
export class MessageRateLimiter {
  private readonly sent = new Map<string, number[]>();

  constructor(
    private readonly limit = MESSAGE_RATE_LIMIT,
    private readonly windowMs = MESSAGE_RATE_WINDOW_MS,
    private readonly now: () => number = Date.now,
  ) {}

  public tryConsume(userId: string): boolean {
    const now = this.now();
    const recent = (this.sent.get(userId) ?? []).filter(
      (time) => now - time < this.windowMs,
    );
    if (recent.length >= this.limit) {
      this.sent.set(userId, recent);
      return false;
    }
    recent.push(now);
    this.sent.set(userId, recent);
    return true;
  }
}
