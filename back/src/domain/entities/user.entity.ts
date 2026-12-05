import { createHash, timingSafeEqual } from 'crypto';
import { Email } from '../value-objects/email.value-object';
import {
  decryptTwoFactorSecret,
  encryptTwoFactorSecret,
} from '../utils/two-factor-cipher';

export const USER_ROLES = ['admin', 'member', 'guest'] as const;
export type UserRole = (typeof USER_ROLES)[number];

const MAX_MAGIC_CODE_ATTEMPTS = 5;

type MagicLinkRecord =
  | { version: 'v1'; tokenHash: string }
  | {
      version: 'v2';
      tokenHash: string;
      codeHash: string;
      expiresAtMs: number;
      attempts: number;
    };

function parseMagicLinkRecord(stored: string | null): MagicLinkRecord | null {
  if (!stored) return null;
  if (!stored.startsWith('v2:')) {
    return { version: 'v1', tokenHash: stored };
  }
  const parts = stored.split(':');
  if (parts.length !== 5) return null;
  const expiresAtMs = Number(parts[3]);
  const attempts = Number(parts[4]);
  if (!Number.isFinite(expiresAtMs) || !Number.isFinite(attempts)) {
    return null;
  }
  return {
    version: 'v2',
    tokenHash: parts[1],
    codeHash: parts[2],
    expiresAtMs,
    attempts,
  };
}

function hashTokenId(tokenId: string): string {
  return createHash('sha256').update(tokenId).digest('hex');
}

function matchesTokenHash(tokenId: string, storedHash: string | null): boolean {
  if (!tokenId || !storedHash) return false;
  const candidate = Buffer.from(hashTokenId(tokenId), 'utf8');
  const expected = Buffer.from(storedHash, 'utf8');
  if (candidate.length !== expected.length) return false;
  return timingSafeEqual(candidate, expected);
}

export interface UserProps {
  id: string;
  email: Email;
  passwordHash: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  role?: UserRole;
  householdId?: string | null;
  avatarUrl?: string | null;
  isVerified?: boolean;
  verificationToken?: string | null;
  twoFactorEnabled?: boolean;
  twoFactorSecret?: string | null;
  twoFactorPendingSecret?: string | null;
  magicLinkTokenHash?: string | null;
  passwordResetTokenHash?: string | null;
  googleId?: string | null;
  hasPassword?: boolean;
  passwordChangedAt?: Date;
  failedLoginAttempts?: number;
  lockUntil?: Date | null;
  lockedUntil?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export class User {
  public readonly id: string;
  public email: Email;
  public passwordHash: string;
  public firstName: string;
  public lastName: string;
  public role: UserRole;
  public householdId: string | null;
  public avatarUrl: string | null;
  public isVerified: boolean;
  public verificationToken: string | null;
  public twoFactorEnabled: boolean;
  public twoFactorSecret: string | null;
  public twoFactorPendingSecret: string | null;
  public magicLinkTokenHash: string | null;
  public passwordResetTokenHash: string | null;
  public googleId: string | null;
  public hasPassword: boolean;
  public passwordChangedAt: Date;
  public failedLoginAttempts: number;
  public lockedUntil: Date | null;
  public readonly createdAt: Date;
  public updatedAt: Date;

  constructor(
    propsOrId: UserProps | string,
    name?: string,
    email?: Email,
    passwordHash?: string,
    role?: UserRole,
    householdId: string | null = null,
    avatarUrl: string | null = null,
    passwordChangedAt: Date = new Date(),
    failedLoginAttempts: number = 0,
    lockedUntil: Date | null = null,
    createdAt: Date = new Date(),
  ) {
    if (typeof propsOrId === 'string') {
      this.id = propsOrId;
      this.email = email!;
      this.passwordHash = passwordHash!;
      this.role = role ?? 'member';
      this.householdId = householdId;
      this.avatarUrl = avatarUrl;
      this.passwordChangedAt = passwordChangedAt;
      this.failedLoginAttempts = failedLoginAttempts;
      this.lockedUntil = lockedUntil;
      this.createdAt = createdAt;
      this.updatedAt = new Date();

      const nameParts = (name ?? '').trim().split(' ');
      this.firstName = nameParts[0] || '';
      this.lastName = nameParts.slice(1).join(' ') || '';
      this.isVerified = false;
      this.verificationToken = null;
      this.twoFactorEnabled = false;
      this.twoFactorSecret = null;
      this.twoFactorPendingSecret = null;
      this.magicLinkTokenHash = null;
      this.passwordResetTokenHash = null;
      this.googleId = null;
      this.hasPassword = true;
    } else {
      const props = propsOrId;
      this.id = props.id;
      this.email = props.email;
      this.passwordHash = props.passwordHash;
      this.firstName =
        props.firstName ?? (props.name ? props.name.split(' ')[0] : '');
      this.lastName =
        props.lastName ??
        (props.name ? props.name.split(' ').slice(1).join(' ') : '');
      this.role = props.role ?? 'member';
      this.householdId = props.householdId ?? null;
      this.avatarUrl = props.avatarUrl ?? null;
      this.isVerified = props.isVerified ?? false;
      this.verificationToken = props.verificationToken ?? null;
      this.twoFactorEnabled = props.twoFactorEnabled ?? false;
      this.twoFactorSecret = props.twoFactorSecret ?? null;
      this.twoFactorPendingSecret = props.twoFactorPendingSecret ?? null;
      this.magicLinkTokenHash = props.magicLinkTokenHash ?? null;
      this.passwordResetTokenHash = props.passwordResetTokenHash ?? null;
      this.googleId = props.googleId ?? null;
      this.hasPassword = props.hasPassword ?? true;
      this.passwordChangedAt = props.passwordChangedAt ?? new Date();
      this.failedLoginAttempts = props.failedLoginAttempts ?? 0;
      this.lockedUntil = props.lockedUntil ?? props.lockUntil ?? null;
      this.createdAt = props.createdAt ?? new Date();
      this.updatedAt = props.updatedAt ?? new Date();
    }
  }

  public get name(): string {
    return `${this.firstName} ${this.lastName}`.trim() || this.firstName;
  }

  public get lockUntil(): Date | null {
    return this.lockedUntil;
  }

  public set lockUntil(date: Date | null) {
    this.lockedUntil = date;
  }

  public recordFailedLogin(lockoutDurationMinutes = 15, maxAttempts = 5): void {
    this.failedLoginAttempts += 1;
    if (this.failedLoginAttempts >= maxAttempts) {
      const now = new Date();
      this.lockedUntil = new Date(
        now.getTime() + lockoutDurationMinutes * 60 * 1000,
      );
    }
    this.updatedAt = new Date();
  }

  public recordSuccessfulLogin(): void {
    this.failedLoginAttempts = 0;
    this.lockedUntil = null;
    this.updatedAt = new Date();
  }

  public isLocked(): boolean {
    if (!this.lockedUntil) return false;
    return this.lockedUntil.getTime() > Date.now();
  }

  public isPasswordExpired(maxDays = 60): boolean {
    const maxAgeMs = maxDays * 24 * 60 * 60 * 1000;
    const ageMs = Date.now() - this.passwordChangedAt.getTime();
    return ageMs > maxAgeMs;
  }

  public updatePassword(
    newPasswordHash: string,
    markHasPassword = true,
  ): void {
    this.passwordHash = newPasswordHash;
    this.hasPassword = markHasPassword;
    this.passwordChangedAt = new Date();
    this.updatedAt = new Date();
  }

  public setVerificationToken(tokenId: string): void {
    this.verificationToken = hashTokenId(tokenId);
    this.isVerified = false;
    this.updatedAt = new Date();
  }

  public consumeVerificationToken(tokenId: string): boolean {
    if (!matchesTokenHash(tokenId, this.verificationToken)) {
      return false;
    }
    this.verifyEmail();
    return true;
  }

  public verifyEmail(): void {
    this.isVerified = true;
    this.verificationToken = null;
    this.updatedAt = new Date();
  }

  public setPendingTwoFactorSecret(plainSecret: string): void {
    this.twoFactorPendingSecret = encryptTwoFactorSecret(plainSecret);
    this.updatedAt = new Date();
  }

  public getPendingTwoFactorSecret(): string | null {
    return this.twoFactorPendingSecret
      ? decryptTwoFactorSecret(this.twoFactorPendingSecret)
      : null;
  }

  public getTwoFactorSecret(): string | null {
    return this.twoFactorSecret
      ? decryptTwoFactorSecret(this.twoFactorSecret)
      : null;
  }

  public enableTwoFactor(secret: string): void {
    this.twoFactorEnabled = true;
    this.twoFactorSecret = encryptTwoFactorSecret(secret);
    this.twoFactorPendingSecret = null;
    this.updatedAt = new Date();
  }

  public disableTwoFactor(): void {
    this.twoFactorEnabled = false;
    this.twoFactorSecret = null;
    this.twoFactorPendingSecret = null;
    this.updatedAt = new Date();
  }

  public setMagicLinkToken(
    tokenId: string,
    code?: string,
    ttlMinutes = 15,
  ): void {
    if (code) {
      const expiresAtMs = Date.now() + ttlMinutes * 60 * 1000;
      const tokenHash = hashTokenId(tokenId);
      const codeHash = hashTokenId(`${this.id}:${code.trim()}`);
      this.magicLinkTokenHash = `v2:${tokenHash}:${codeHash}:${expiresAtMs}:0`;
    } else {
      this.magicLinkTokenHash = hashTokenId(tokenId);
    }
    this.updatedAt = new Date();
  }

  public consumeMagicLinkToken(tokenId: string): boolean {
    const record = parseMagicLinkRecord(this.magicLinkTokenHash);
    if (!record) return false;

    if (record.version === 'v2' && Date.now() > record.expiresAtMs) {
      this.magicLinkTokenHash = null;
      this.updatedAt = new Date();
      return false;
    }

    if (!matchesTokenHash(tokenId, record.tokenHash)) {
      return false;
    }
    this.magicLinkTokenHash = null;
    this.updatedAt = new Date();
    return true;
  }

  public consumeMagicLinkCode(code: string): boolean {
    const record = parseMagicLinkRecord(this.magicLinkTokenHash);
    if (!record || record.version !== 'v2') {
      return false;
    }

    if (
      Date.now() > record.expiresAtMs ||
      record.attempts >= MAX_MAGIC_CODE_ATTEMPTS
    ) {
      this.magicLinkTokenHash = null;
      this.updatedAt = new Date();
      return false;
    }

    const normalized = code.trim();
    if (matchesTokenHash(`${this.id}:${normalized}`, record.codeHash)) {
      this.magicLinkTokenHash = null;
      this.updatedAt = new Date();
      return true;
    }

    const nextAttempts = record.attempts + 1;
    this.magicLinkTokenHash =
      nextAttempts >= MAX_MAGIC_CODE_ATTEMPTS
        ? null
        : `v2:${record.tokenHash}:${record.codeHash}:${record.expiresAtMs}:${nextAttempts}`;
    this.updatedAt = new Date();
    return false;
  }

  public setPasswordResetToken(tokenId: string): void {
    this.passwordResetTokenHash = hashTokenId(tokenId);
    this.updatedAt = new Date();
  }

  public hasValidPasswordResetToken(tokenId: string): boolean {
    return matchesTokenHash(tokenId, this.passwordResetTokenHash);
  }

  public consumePasswordResetToken(tokenId: string): boolean {
    if (!matchesTokenHash(tokenId, this.passwordResetTokenHash)) {
      return false;
    }
    this.passwordResetTokenHash = null;
    this.updatedAt = new Date();
    return true;
  }

  public linkGoogleAccount(
    googleId: string,
    avatarUrl?: string | null,
  ): void {
    this.googleId = googleId;
    if (avatarUrl && !this.avatarUrl) {
      this.avatarUrl = avatarUrl;
    }
    this.updatedAt = new Date();
  }

  public unlinkGoogleAccount(): void {
    this.googleId = null;
    this.updatedAt = new Date();
  }
}
