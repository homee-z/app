import { ServiceUnavailableException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { HealthController } from './health.controller';

describe('HealthController', () => {
  it('reports ok when the database answers', async () => {
    const dataSource = { query: jest.fn(async () => [{ '?column?': 1 }]) };
    const controller = new HealthController(
      dataSource as unknown as DataSource,
    );

    await expect(controller.check()).resolves.toEqual({
      status: 'ok',
      database: 'up',
    });
    expect(dataSource.query).toHaveBeenCalledWith('SELECT 1');
  });

  it('answers 503 when the database is down', async () => {
    const dataSource = {
      query: jest.fn(async () => {
        throw new Error('connection refused');
      }),
    };
    const controller = new HealthController(
      dataSource as unknown as DataSource,
    );

    await expect(controller.check()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});
