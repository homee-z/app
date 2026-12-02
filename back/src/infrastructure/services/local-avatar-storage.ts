import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { mkdir, readFile, unlink, writeFile } from 'fs/promises';
import { join, resolve } from 'path';
import {
  AvatarExtension,
  AvatarStorageInterface,
} from '../../application/services/avatar-storage.interface';
import { isAvatarFileName } from '../../application/usecases/users/avatar-file';

const isMissing = (e: unknown) =>
  (e as NodeJS.ErrnoException)?.code === 'ENOENT';

@Injectable()
export class LocalAvatarStorage implements AvatarStorageInterface {
  private readonly dir = join(
    resolve(process.env.UPLOADS_DIR ?? 'uploads'),
    'avatars',
  );

  async save(extension: AvatarExtension, content: Buffer): Promise<string> {
    const fileName = `${randomUUID()}.${extension}`;
    await mkdir(this.dir, { recursive: true });
    await writeFile(join(this.dir, fileName), content, { flag: 'wx' });
    return fileName;
  }

  async remove(fileName: string): Promise<void> {
    if (!isAvatarFileName(fileName)) return;
    try {
      await unlink(join(this.dir, fileName));
    } catch (e) {
      if (!isMissing(e)) throw e;
    }
  }

  async read(fileName: string): Promise<Buffer | null> {
    if (!isAvatarFileName(fileName)) return null;
    try {
      return await readFile(join(this.dir, fileName));
    } catch (e) {
      if (isMissing(e)) return null;
      throw e;
    }
  }
}
