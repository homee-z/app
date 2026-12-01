export const TWO_FACTOR_SERVICE = Symbol('TWO_FACTOR_SERVICE');

export interface ITwoFactorService {
  generateSecret(): string;
  generateQrCodeDataUrl(
    email: string,
    issuer: string,
    secret: string,
  ): Promise<string>;
  verifyToken(token: string, secret: string): boolean;
}

