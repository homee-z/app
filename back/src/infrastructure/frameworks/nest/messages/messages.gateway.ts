import {
  ConnectedSocket,
  MessageBody,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Inject, Logger, Optional } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { isUUID } from 'class-validator';
import { Namespace, Server, Socket } from 'socket.io';
import { SendMessageUseCase } from '../../../../application/usecases/messages/send-message.usecase';
import {
  HOUSEHOLD_MEMBER_REPOSITORY,
  HouseholdMemberRepositoryInterface,
} from '../../../../application/repositories/household-member.repository.interface';
import {
  IUserSessionRepository,
  USER_SESSION_REPOSITORY,
} from '../../../../application/repositories/user-session.repository.interface';
import { requireActiveMember } from '../../../../application/usecases/households/household-access';
import { MESSAGE_RATE_ERROR, MessageRateLimiter } from './message-rate-limiter';

interface AuthenticatedSocket extends Socket {
  data: SocketUser;
}

interface SocketUser {
  userId?: string;
  sessionId?: string;
}

const readField = (payload: unknown, key: string): unknown =>
  typeof payload === 'object' && payload !== null
    ? (payload as Record<string, unknown>)[key]
    : undefined;

const readHouseholdId = (payload: unknown): string | null => {
  const value = readField(payload, 'householdId');
  return typeof value === 'string' && isUUID(value) ? value : null;
};

const householdRoom = (householdId: string) => `household:${householdId}`;

// Rooms par foyer : chaque client rejoint explicitement household:<id> après connexion,
// et ne reçoit les messages que des foyers qu'il a rejoints.
@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL ?? 'http://localhost:3000',
    credentials: true,
  },
  namespace: '/messages',
})
export class MessagesGateway implements OnGatewayInit, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(MessagesGateway.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly sendMessage: SendMessageUseCase,
    @Inject(HOUSEHOLD_MEMBER_REPOSITORY)
    private readonly householdMemberRepository: HouseholdMemberRepositoryInterface,
    private readonly rateLimiter: MessageRateLimiter,
    @Optional()
    @Inject(USER_SESSION_REPOSITORY)
    private readonly sessionRepository?: IUserSessionRepository,
  ) {}

  // Authentification pendant le handshake : le client ne reçoit "connect" qu'une fois
  // authentifié, donc aucun message ne peut arriver avant que userId soit connu.
  // En cas de refus, le client reçoit "connect_error" et peut rafraîchir sa session.
  public afterInit(server: Server | Namespace): void {
    server.use((client, next) => {
      this.authenticate(client as AuthenticatedSocket)
        .then(() => next())
        .catch(() => next(new Error('Authentification requise')));
    });
  }

  public async authenticate(client: AuthenticatedSocket): Promise<void> {
    const token = this.extractToken(client);
    if (!token) throw new Error('Token manquant');

    const payload = await this.jwtService.verifyAsync(token);
    if (payload.type !== 'access') throw new Error('Type de token invalide');
    if (!(await this.isSessionValid(payload.sub, payload.sessionId))) {
      throw new Error('Session révoquée ou expirée');
    }
    client.data.userId = payload.sub;
    client.data.sessionId = payload.sessionId;
  }

  public handleDisconnect(client: AuthenticatedSocket): void {
    this.logger.debug(`Client déconnecté: ${client.id}`);
  }

  @SubscribeMessage('joinHousehold')
  public async handleJoinHousehold(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: unknown,
  ): Promise<void> {
    const userId = client.data.userId;
    if (!userId) {
      client.emit('error', { message: 'Authentification requise' });
      return;
    }
    const householdId = readHouseholdId(payload);
    if (!householdId) {
      client.emit('error', { message: 'Foyer invalide' });
      return;
    }

    try {
      const membership = await requireActiveMember(
        this.householdMemberRepository,
        householdId,
        userId,
      );
      // Le chat est privé : les invités n'y ont pas accès.
      if (membership.role === 'guest') {
        client.emit('error', { message: 'Un invité n’a pas accès au chat' });
        return;
      }
      await client.join(householdRoom(householdId));
      client.emit('joinedHousehold', { householdId });
    } catch {
      client.emit('error', { message: 'Foyer introuvable ou accès refusé' });
    }
  }

  @SubscribeMessage('leaveHousehold')
  public async handleLeaveHousehold(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: unknown,
  ): Promise<void> {
    const householdId = readHouseholdId(payload);
    if (!householdId) {
      client.emit('error', { message: 'Foyer invalide' });
      return;
    }
    await client.leave(householdRoom(householdId));
  }

  @SubscribeMessage('sendMessage')
  public async handleSendMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: unknown,
  ): Promise<void> {
    const userId = client.data.userId;
    if (!userId) {
      client.emit('error', { message: 'Authentification requise' });
      return;
    }
    const householdId = readHouseholdId(payload);
    const content = readField(payload, 'content');
    if (!householdId || typeof content !== 'string') {
      client.emit('error', { message: 'Message invalide' });
      return;
    }
    if (!this.rateLimiter.tryConsume(userId)) {
      client.emit('error', { message: MESSAGE_RATE_ERROR });
      return;
    }

    try {
      const message = await this.sendMessage.execute({
        userId,
        householdId,
        content,
      });
      await this.broadcastMessage(householdId, message);
    } catch (error) {
      client.emit('error', {
        message: error instanceof Error ? error.message : 'Envoi impossible',
      });
    }
  }

  public broadcastMessage(
    householdId: string,
    message: unknown,
  ): Promise<void> {
    return this.broadcast(householdId, 'newMessage', message);
  }

  private async broadcast(
    householdId: string,
    event: string,
    data: unknown,
  ): Promise<void> {
    const room = householdRoom(householdId);
    const sockets = await this.server.in(room).fetchSockets();
    await Promise.all(
      sockets.map(async (socket) => {
        const user = socket.data as SocketUser;
        if (!user.userId) return socket.leave(room);
        if (!(await this.isSessionValid(user.userId, user.sessionId))) {
          return socket.disconnect(true);
        }
        const member = await this.householdMemberRepository.findOne(
          householdId,
          user.userId,
        );
        if (!member?.isActive() || member.role === 'guest') {
          return socket.leave(room);
        }
        socket.emit(event, data);
      }),
    );
  }

  private async isSessionValid(
    userId: string,
    sessionId: string | undefined,
  ): Promise<boolean> {
    if (!this.sessionRepository) return true;
    if (!sessionId) return false;
    const session = await this.sessionRepository.findById(sessionId);
    return !!session && !session.isRevoked && session.userId === userId;
  }

  private extractToken(client: Socket): string | undefined {
    // 1. auth.token (pattern standard du client Socket.io)
    const authToken = client.handshake.auth?.token as string | undefined;
    if (authToken) return authToken;

    // 2. Cookie access_token (comme pour le REST, en SSR)
    const cookieHeader = client.handshake.headers.cookie;
    if (cookieHeader) {
      const match = cookieHeader
        .split(';')
        .map((part) => part.trim())
        .find((part) => part.startsWith('access_token='));
      if (match) return decodeURIComponent(match.split('=')[1]);
    }

    // 3. Header Authorization (fallback)
    const authHeader = client.handshake.headers.authorization;
    const [type, token] = authHeader?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}
