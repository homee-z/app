export const AVATAR_STORAGE = Symbol('AVATAR_STORAGE');

export type AvatarExtension = 'jpg' | 'png';

export interface AvatarStorageInterface {
  save(extension: AvatarExtension, content: Buffer): Promise<string>;
  remove(fileName: string): Promise<void>;
  read(fileName: string): Promise<Buffer | null>;
}
