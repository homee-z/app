import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { UsersModule } from './users.module';
import { UsersController } from './users.controller';
import { AvatarsController } from './avatars.controller';
import { UserSettingsController } from './user-settings.controller';

@Module({
  imports: [UsersModule, AuthModule],
  controllers: [UsersController, UserSettingsController, AvatarsController],
})
export class UsersHttpModule {}
