import { JwtService } from '@nestjs/jwt';
import { Server } from 'socket.io';
import { HouseholdMember } from '../../../../domain/entities/household-member.entity';
import { UserSession } from '../../../../domain/entities/user-session.entity';
import { IUserSessionRepository } from '../../../../application/repositories/user-session.repository.interface';
import { SendMessageUseCase } from '../../../../application/usecases/messages/send-message.usecase';
import { HouseholdMemberInMemoryRepository } from '../../../repositories/in-memory/household-member.in-memory.repository';
import { MessagesGateway } from './messages.gateway';

const HOUSEHOLD = '6f1c2a4e-8b3d-4c5e-9f7a-1b2c3d4e5f60';

const member = (userId: string, status: 'active' | 'pending' = 'active') =>
  new HouseholdMember({
    id: `m-${userId}`,
    userId,
    householdId: HOUSEHOLD,
    role: 'member',
    status,
  });

const fakeClient = (data: { userId?: string; sessionId?: string } = {}) => ({
  id: 'socket-1',
  data,
  handshake: { auth: { token: 'token' }, headers: {} },
  emit: jest.fn(),
  join: jest.fn(),
  leave: jest.fn(),
  disconnect: jest.fn(),
});

type FakeClient = ReturnType<typeof fakeClient>;

describe('MessagesGateway', () => {
  let members: HouseholdMemberInMemoryRepository;
  let sessions: Record<string, { userId: string; isRevoked: boolean }>;
  let jwt: { verifyAsync: jest.Mock };
  let sendMessage: { execute: jest.Mock };
  let roomSockets: FakeClient[];
  let gateway: MessagesGateway;

  beforeEach(async () => {
    members = new HouseholdMemberInMemoryRepository();
    sessions = {
      's-alice': { userId: 'alice', isRevoked: false },
      's-bob': { userId: 'bob', isRevoked: false },
    };
    jwt = { verifyAsync: jest.fn() };
    sendMessage = {
      execute: jest.fn(async () => ({ id: 'msg-1', content: 'Salut' })),
    };
    roomSockets = [];
    const sessionRepository = {
      findById: jest.fn(
        async (id: string) => (sessions[id] as UserSession | undefined) ?? null,
      ),
    } as unknown as IUserSessionRepository;

    gateway = new MessagesGateway(
      jwt as unknown as JwtService,
      sendMessage as unknown as SendMessageUseCase,
      members,
      sessionRepository,
    );
    gateway.server = {
      in: jest.fn(() => ({ fetchSockets: async () => roomSockets })),
    } as unknown as Server;

    await members.save(member('alice'));
    await members.save(member('bob'));
  });

  describe('connection', () => {
    it('accepts an access token with a valid session', async () => {
      jwt.verifyAsync.mockResolvedValue({
        sub: 'alice',
        sessionId: 's-alice',
        type: 'access',
      });
      const client = fakeClient();

      await gateway.handleConnection(client as never);

      expect(client.data).toEqual({ userId: 'alice', sessionId: 's-alice' });
      expect(client.disconnect).not.toHaveBeenCalled();
    });

    it('refuses a refresh token', async () => {
      jwt.verifyAsync.mockResolvedValue({
        sub: 'alice',
        sessionId: 's-alice',
        type: 'refresh',
      });
      const client = fakeClient();

      await gateway.handleConnection(client as never);

      expect(client.disconnect).toHaveBeenCalledWith(true);
      expect(client.data.userId).toBeUndefined();
    });
  });

  describe('payload validation', () => {
    it('rejects a missing or invalid household id without crashing', async () => {
      const client = fakeClient({ userId: 'alice', sessionId: 's-alice' });

      await gateway.handleLeaveHousehold(client as never, null);
      await gateway.handleJoinHousehold(client as never, {
        householdId: 'nope',
      });
      await gateway.handleSendMessage(client as never, {
        householdId: HOUSEHOLD,
      });

      expect(client.leave).not.toHaveBeenCalled();
      expect(client.join).not.toHaveBeenCalled();
      expect(sendMessage.execute).not.toHaveBeenCalled();
      expect(client.emit).toHaveBeenCalledTimes(3);
    });
  });

  describe('broadcast', () => {
    it('only delivers messages to active members with a valid session', async () => {
      const alice = fakeClient({ userId: 'alice', sessionId: 's-alice' });
      const bob = fakeClient({ userId: 'bob', sessionId: 's-bob' });
      const expelled = fakeClient({ userId: 'carol', sessionId: 's-carol' });
      const revoked = fakeClient({ userId: 'bob', sessionId: 's-old' });
      sessions['s-carol'] = { userId: 'carol', isRevoked: false };
      sessions['s-old'] = { userId: 'bob', isRevoked: true };
      roomSockets = [alice, bob, expelled, revoked];

      await gateway.handleSendMessage(alice as never, {
        householdId: HOUSEHOLD,
        content: 'Salut',
      });

      const message = { id: 'msg-1', content: 'Salut' };
      expect(alice.emit).toHaveBeenCalledWith('newMessage', message);
      expect(bob.emit).toHaveBeenCalledWith('newMessage', message);
      expect(expelled.emit).not.toHaveBeenCalled();
      expect(expelled.leave).toHaveBeenCalledWith(`household:${HOUSEHOLD}`);
      expect(revoked.emit).not.toHaveBeenCalled();
      expect(revoked.disconnect).toHaveBeenCalledWith(true);
    });
  });
});
