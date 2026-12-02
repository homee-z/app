import { User } from '../../../domain/entities/user.entity';
import { Email } from '../../../domain/value-objects/email.value-object';
import { DomainError } from '../../../domain/errors/domain.error';
import { UserInMemoryRepository } from '../../../infrastructure/repositories/in-memory/user.in-memory.repository';
import {
  AvatarExtension,
  AvatarStorageInterface,
} from '../../services/avatar-storage.interface';
import { UploadAvatarUsecase } from './upload-avatar.usecase';
import { DeleteAvatarUsecase } from './delete-avatar.usecase';
import { DeleteAccountUsecase } from './delete-account.usecase';
import { MAX_AVATAR_BYTES, storedAvatarFileName } from './avatar-file';

class FakeAvatarStorage implements AvatarStorageInterface {
  files = new Map<string, Buffer>();
  private next = 1;

  async save(extension: AvatarExtension, content: Buffer) {
    const name = `00000000-0000-4000-8000-${String(this.next++).padStart(12, '0')}.${extension}`;
    this.files.set(name, content);
    return name;
  }
  async remove(fileName: string) {
    this.files.delete(fileName);
  }
  async read(fileName: string) {
    return this.files.get(fileName) ?? null;
  }
}

const BASE = 'https://api.home-ez.app';
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1]);
const JPG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1]);

describe('Avatar use cases', () => {
  let users: UserInMemoryRepository;
  let storage: FakeAvatarStorage;
  let upload: UploadAvatarUsecase;

  beforeEach(async () => {
    users = new UserInMemoryRepository();
    storage = new FakeAvatarStorage();
    upload = new UploadAvatarUsecase(users, storage);
    await users.save(
      new User({
        id: 'u1',
        email: new Email('lyly@homeez.fr'),
        passwordHash: 'hash',
        firstName: 'Lyly',
        lastName: 'Martin',
      }),
    );
  });

  it('stores a PNG and returns the public avatar URL', async () => {
    const profile = await upload.execute('u1', PNG, BASE);

    expect(profile.avatarUrl).toMatch(
      /^https:\/\/api\.home-ez\.app\/avatars\/[0-9a-f-]{36}\.png$/,
    );
    expect(storage.files.size).toBe(1);
  });

  it('accepts a JPEG', async () => {
    const profile = await upload.execute('u1', JPG, BASE);
    expect(profile.avatarUrl).toMatch(/\.jpg$/);
  });

  it('rejects a file that is not a JPG or a PNG', async () => {
    await expect(
      upload.execute('u1', Buffer.from('GIF89a'), BASE),
    ).rejects.toBeInstanceOf(DomainError);
    expect(storage.files.size).toBe(0);
  });

  it('rejects an empty upload', async () => {
    await expect(
      upload.execute('u1', Buffer.alloc(0), BASE),
    ).rejects.toBeInstanceOf(DomainError);
  });

  it('rejects a photo over 2 MB', async () => {
    const big = Buffer.concat([PNG, Buffer.alloc(MAX_AVATAR_BYTES)]);
    await expect(upload.execute('u1', big, BASE)).rejects.toThrow('2 Mo');
    expect(storage.files.size).toBe(0);
  });

  it('removes the previous uploaded avatar', async () => {
    const first = await upload.execute('u1', PNG, BASE);
    await upload.execute('u1', JPG, BASE);

    expect(storage.files.size).toBe(1);
    expect(storage.files.has(storedAvatarFileName(first.avatarUrl)!)).toBe(
      false,
    );
  });

  it('does not try to remove an external avatar (Google)', async () => {
    const user = await users.findById('u1');
    user!.avatarUrl = 'https://lh3.googleusercontent.com/a/photo';
    await users.update(user!);
    const removeSpy = jest.spyOn(storage, 'remove');

    await upload.execute('u1', PNG, BASE);

    expect(removeSpy).not.toHaveBeenCalled();
  });

  it('deletes the avatar and its file', async () => {
    await upload.execute('u1', PNG, BASE);

    const profile = await new DeleteAvatarUsecase(users, storage).execute('u1');

    expect(profile.avatarUrl).toBeNull();
    expect(storage.files.size).toBe(0);
  });

  it('removes the avatar file when the account is deleted', async () => {
    await upload.execute('u1', PNG, BASE);

    await new DeleteAccountUsecase(
      users,
      undefined,
      undefined,
      undefined,
      undefined,
      storage,
    ).execute('u1');

    expect(await users.findById('u1')).toBeNull();
    expect(storage.files.size).toBe(0);
  });
});
