import { AvatarExtension } from '../../services/avatar-storage.interface';

export const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

const AVATAR_FILE_NAME = /^[0-9a-f-]{36}\.(jpg|png)$/;

export function detectAvatarExtension(content: Buffer): AvatarExtension | null {
  if (
    content.length >= 3 &&
    content[0] === 0xff &&
    content[1] === 0xd8 &&
    content[2] === 0xff
  ) {
    return 'jpg';
  }
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (content.length >= png.length && png.every((b, i) => content[i] === b)) {
    return 'png';
  }
  return null;
}

export function isAvatarFileName(fileName: string): boolean {
  return AVATAR_FILE_NAME.test(fileName);
}

export function storedAvatarFileName(avatarUrl: string | null): string | null {
  if (!avatarUrl) return null;
  const match = /\/avatars\/([^/?#]+)$/.exec(avatarUrl);
  return match && isAvatarFileName(match[1]) ? match[1] : null;
}
