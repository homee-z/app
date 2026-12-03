import {
  Controller,
  Get,
  Inject,
  NotFoundException,
  Param,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import {
  AVATAR_STORAGE,
  type AvatarStorageInterface,
} from '../../../../application/services/avatar-storage.interface';

@Controller('avatars')
export class AvatarsController {
  constructor(
    @Inject(AVATAR_STORAGE) private readonly storage: AvatarStorageInterface,
  ) {}

  @Get(':file')
  async get(@Param('file') file: string, @Res() res: Response) {
    const content = await this.storage.read(file);
    if (!content) throw new NotFoundException('Avatar introuvable');
    res
      .type(file.endsWith('.png') ? 'image/png' : 'image/jpeg')
      .set('Cache-Control', 'public, max-age=31536000, immutable')
      .send(content);
  }
}
