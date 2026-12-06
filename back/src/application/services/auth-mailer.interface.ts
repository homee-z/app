export const AUTH_MAILER = Symbol('AUTH_MAILER');

export interface IAuthMailer {
  sendEmailVerification(params: {
    to: string;
    firstName: string;
    verificationUrl: string;
    isResend?: boolean;
  }): Promise<void>;

  sendMagicLink(params: {
    to: string;
    firstName: string;
    magicLinkUrl: string;
    code: string;
  }): Promise<void>;

  sendPasswordReset(params: {
    to: string;
    firstName: string;
    resetPasswordUrl: string;
  }): Promise<void>;

  sendPasswordChangedAlert(params: {
    to: string;
    firstName: string;
    source: 'reset' | 'settings';
  }): Promise<void>;

  sendTwoFactorEnabledAlert(params: {
    to: string;
    firstName: string;
  }): Promise<void>;
}

