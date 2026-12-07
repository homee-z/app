import { BadRequestException, HttpException } from '@nestjs/common';
import { SendMessageUseCase } from '../../../../application/usecases/messages/send-message.usecase';
import { GetMessageHistoryUseCase } from '../../../../application/usecases/messages/get-message-history.usecase';
import { MessagesController } from './messages.controller';
import { MessagesGateway } from './messages.gateway';
import { MessageRateLimiter } from './message-rate-limiter';

const HOUSEHOLD = '6f1c2a4e-8b3d-4c5e-9f7a-1b2c3d4e5f60';
const user = { sub: 'alice' };
const message = { id: 'msg-1', householdId: HOUSEHOLD, content: 'Salut' };

describe('MessagesController', () => {
  let sendMessage: { execute: jest.Mock };
  let history: { execute: jest.Mock };
  let gateway: { broadcastMessage: jest.Mock };
  let controller: MessagesController;

  beforeEach(() => {
    sendMessage = { execute: jest.fn(async () => message) };
    history = { execute: jest.fn(async () => []) };
    gateway = { broadcastMessage: jest.fn(async () => undefined) };
    controller = new MessagesController(
      sendMessage as unknown as SendMessageUseCase,
      history as unknown as GetMessageHistoryUseCase,
      gateway as unknown as MessagesGateway,
      new MessageRateLimiter(1),
    );
  });

  it('broadcasts a message sent over REST', async () => {
    await expect(
      controller.create(user, HOUSEHOLD, { content: 'Salut' }),
    ).resolves.toEqual(message);
    expect(gateway.broadcastMessage).toHaveBeenCalledWith(HOUSEHOLD, message);
  });

  it('still returns the message when the broadcast fails', async () => {
    gateway.broadcastMessage.mockRejectedValue(new Error('socket down'));

    await expect(
      controller.create(user, HOUSEHOLD, { content: 'Salut' }),
    ).resolves.toEqual(message);
  });

  it('refuses messages beyond the rate limit with 429', async () => {
    await controller.create(user, HOUSEHOLD, { content: 'Salut' });

    await expect(
      controller.create(user, HOUSEHOLD, { content: 'Encore' }),
    ).rejects.toMatchObject({ status: 429 } as Partial<HttpException>);
    expect(sendMessage.execute).toHaveBeenCalledTimes(1);
  });

  it('validates the history query', () => {
    expect(() => controller.findAll(user, HOUSEHOLD, '0')).toThrow(
      BadRequestException,
    );
    expect(() => controller.findAll(user, HOUSEHOLD, '500')).toThrow(
      BadRequestException,
    );
    expect(() => controller.findAll(user, HOUSEHOLD, 'abc')).toThrow(
      BadRequestException,
    );
    expect(() =>
      controller.findAll(user, HOUSEHOLD, undefined, 'pas-une-date'),
    ).toThrow(BadRequestException);

    void controller.findAll(user, HOUSEHOLD, '20', '2026-12-01T10:00:00.000Z');
    expect(history.execute).toHaveBeenCalledWith({
      userId: 'alice',
      householdId: HOUSEHOLD,
      limit: 20,
      before: new Date('2026-12-01T10:00:00.000Z'),
    });
  });
});
