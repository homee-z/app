import { MessageRateLimiter } from './message-rate-limiter';

describe('MessageRateLimiter', () => {
  it('allows up to the limit within the window, then frees slots', () => {
    let now = 0;
    const limiter = new MessageRateLimiter(2, 1000, () => now);

    expect(limiter.tryConsume('alice')).toBe(true);
    expect(limiter.tryConsume('alice')).toBe(true);
    expect(limiter.tryConsume('alice')).toBe(false);

    now = 1000;
    expect(limiter.tryConsume('alice')).toBe(true);
  });

  it('counts each user separately', () => {
    const limiter = new MessageRateLimiter(1, 1000, () => 0);

    expect(limiter.tryConsume('alice')).toBe(true);
    expect(limiter.tryConsume('bob')).toBe(true);
    expect(limiter.tryConsume('alice')).toBe(false);
  });
});
