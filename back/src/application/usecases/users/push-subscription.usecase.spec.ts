import { DomainError } from '../../../domain/errors/domain.error';
import { PushSubscriptionInMemoryRepository } from '../../../infrastructure/repositories/in-memory/push-subscription.in-memory.repository';
import {
  RegisterPushSubscriptionUsecase,
  RemovePushSubscriptionUsecase,
} from './push-subscription.usecase';

const input = {
  endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
  p256dh: 'key',
  auth: 'secret',
};

describe('Push subscription use cases', () => {
  let repo: PushSubscriptionInMemoryRepository;
  let register: RegisterPushSubscriptionUsecase;
  let remove: RemovePushSubscriptionUsecase;

  beforeEach(() => {
    repo = new PushSubscriptionInMemoryRepository();
    register = new RegisterPushSubscriptionUsecase(repo);
    remove = new RemovePushSubscriptionUsecase(repo);
  });

  it('registers a subscription once', async () => {
    await register.execute('u1', input);
    await register.execute('u1', input);

    expect(await repo.findByUser('u1')).toHaveLength(1);
  });

  it('moves the browser subscription to the user who registers it last', async () => {
    await register.execute('u1', input);
    await register.execute('u2', input);

    expect(await repo.findByUser('u1')).toHaveLength(0);
    expect(await repo.findByUser('u2')).toHaveLength(1);
  });

  it('replaces the keys when the browser renews them', async () => {
    await register.execute('u1', input);
    await register.execute('u1', { ...input, auth: 'new-secret' });

    const [sub] = await repo.findByUser('u1');
    expect(sub.auth).toBe('new-secret');
  });

  it('rejects an endpoint that is not https', async () => {
    await expect(
      register.execute('u1', { ...input, endpoint: 'http://push.test/x' }),
    ).rejects.toBeInstanceOf(DomainError);
  });

  it('only removes a subscription of the same user', async () => {
    await register.execute('u1', input);

    await remove.execute('u2', input.endpoint);
    expect(await repo.findByUser('u1')).toHaveLength(1);

    await remove.execute('u1', input.endpoint);
    expect(await repo.findByUser('u1')).toHaveLength(0);
  });
});
