import { generateSecret, generateURI, verifySync } from 'otplib';
import * as QRCode from 'qrcode';
import { ITwoFactorService } from '../../application/services/two-factor-service.interface';

export class OtplibTwoFactorService implements ITwoFactorService {
  generateSecret(): string {
    return generateSecret();
  }

  async generateQrCodeDataUrl(
    email: string,
    issuer: string,
    secret: string,
  ): Promise<string> {
    const otpauthUrl = generateURI({
      label: email,
      issuer,
      secret,
    });
    return QRCode.toDataURL(otpauthUrl);
  }

  verifyToken(token: string, secret: string): boolean {
    const result = verifySync({
      token: token.trim(),
      secret,
    });
    return result.valid;
  }
}

