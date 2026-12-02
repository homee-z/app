import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from 'crypto';

const PREFIX = 'enc:v1:';

function getEncryptionKey(): Buffer {
  const rawKey =
    process.env.TWO_FACTOR_ENCRYPTION_KEY ||
    (process.env.NODE_ENV === 'production'
      ? undefined
      : 'dev_only_two_factor_encryption_key_32b');

  if (!rawKey) {
    throw new Error(
      'Variable d environnement TWO_FACTOR_ENCRYPTION_KEY manquante.',
    );
  }

  return createHash('sha256').update(rawKey).digest();
}

export function encryptTwoFactorSecret(plainSecret: string): string {
  const key = getEncryptionKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plainSecret, 'utf8'),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `${PREFIX}${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptTwoFactorSecret(storedSecret: string): string {
  if (!storedSecret.startsWith(PREFIX)) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Secret 2FA non chiffré');
    }
    return storedSecret;
  }

  const parts = storedSecret.slice(PREFIX.length).split(':');
  if (parts.length !== 3) {
    throw new Error('Format de secret 2FA chiffré invalide');
  }

  const [ivHex, tagHex, dataHex] = parts;
  const key = getEncryptionKey();
  const decipher = createDecipheriv(
    'aes-256-gcm',
    key,
    Buffer.from(ivHex, 'hex'),
  );
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));

  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, 'hex')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

