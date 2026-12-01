import { Module } from '@nestjs/common';
import { AuthModule } from '../auth.module';
import { UsersModule } from './users.module';
import { UsersController } from './users.controller';

@Module({
  imports: [UsersModule, AuthModule],
  controllers: [UsersController],
})
export class UsersHttpModule {}
