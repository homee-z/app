import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request } from 'express';
import { AuthGuard } from '../guards/auth.guard';
import { CurrentUser } from '../decorators/current-user.decorator';
import { UploadAvatarUsecase } from '../../../../application/usecases/users/upload-avatar.usecase';
import { DeleteAvatarUsecase } from '../../../../application/usecases/users/delete-avatar.usecase';
import {
  GetNotificationPreferencesUsecase,
  UpdateNotificationPreferencesUsecase,
} from '../../../../application/usecases/users/notification-preferences.usecase';
import {
  RegisterPushSubscriptionUsecase,
  RemovePushSubscriptionUsecase,
} from '../../../../application/usecases/users/push-subscription.usecase';
import { SendPushNotificationUsecase } from '../../../../application/usecases/users/send-push-notification.usecase';
import { UpdateNotificationPreferencesDto } from './dto/notification-preferences.dto';
import {
  RegisterPushSubscriptionDto,
  RemovePushSubscriptionDto,
} from './dto/push-subscription.dto';

const AVATAR_UPLOAD_LIMIT = 5 * 1024 * 1024;

type Me = { sub: string };

@Controller('users/me')
@UseGuards(AuthGuard)
export class UserSettingsController {
  constructor(
    private readonly uploadAvatar: UploadAvatarUsecase,
    private readonly deleteAvatar: DeleteAvatarUsecase,
    private readonly getNotifications: GetNotificationPreferencesUsecase,
    private readonly updateNotifications: UpdateNotificationPreferencesUsecase,
    private readonly registerPush: RegisterPushSubscriptionUsecase,
    private readonly removePush: RemovePushSubscriptionUsecase,
    private readonly sendPush: SendPushNotificationUsecase,
  ) {}

  @Post('avatar')
  @UseInterceptors(
    FileInterceptor('avatar', { limits: { fileSize: AVATAR_UPLOAD_LIMIT } }),
  )
  setAvatar(
    @CurrentUser() user: Me,
    @UploadedFile() file: { buffer: Buffer } | undefined,
    @Req() req: Request,
  ) {
    return this.uploadAvatar.execute(
      user.sub,
      file?.buffer ?? Buffer.alloc(0),
      `${req.protocol}://${req.get('host')}`,
    );
  }

  @Delete('avatar')
  removeAvatar(@CurrentUser() user: Me) {
    return this.deleteAvatar.execute(user.sub);
  }

  @Get('notifications')
  notifications(@CurrentUser() user: Me) {
    return this.getNotifications.execute(user.sub);
  }

  @Patch('notifications')
  setNotifications(
    @CurrentUser() user: Me,
    @Body() dto: UpdateNotificationPreferencesDto,
  ) {
    return this.updateNotifications.execute(user.sub, dto);
  }

  @Get('push-subscriptions/public-key')
  pushPublicKey() {
    return { publicKey: process.env.VAPID_PUBLIC_KEY || null };
  }

  @Post('push-subscriptions')
  async addPushSubscription(
    @CurrentUser() user: Me,
    @Body() dto: RegisterPushSubscriptionDto,
  ) {
    await this.registerPush.execute(user.sub, {
      endpoint: dto.endpoint,
      p256dh: dto.keys.p256dh,
      auth: dto.keys.auth,
    });
  }

  @Delete('push-subscriptions')
  async removePushSubscription(
    @CurrentUser() user: Me,
    @Body() dto: RemovePushSubscriptionDto,
  ) {
    await this.removePush.execute(user.sub, dto.endpoint);
  }

  @Post('push-subscriptions/test')
  sendTestPush(@CurrentUser() user: Me) {
    return this.sendPush.execute(
      user.sub,
      {
        title: "Homee'z",
        body: 'Les notifications push sont bien activées sur cet appareil.',
        url: '/parametres/profil',
      },
      { ignorePreference: true },
    );
  }
}
