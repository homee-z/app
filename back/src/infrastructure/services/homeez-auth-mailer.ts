import { Inject, Injectable } from '@nestjs/common';
import { IAuthMailer } from '../../application/services/auth-mailer.interface';
import {
  IMailSender,
  MAIL_SENDER,
} from '../../application/services/mail-sender.interface';
import { renderHomeezEmail } from './email-template';

@Injectable()
export class HomeezAuthMailer implements IAuthMailer {
  constructor(
    @Inject(MAIL_SENDER) private readonly mailSender: IMailSender,
  ) {}

  async sendEmailVerification(params: {
    to: string;
    firstName: string;
    verificationUrl: string;
    isResend?: boolean;
  }): Promise<void> {
    const paragraph = params.isResend
      ? 'Cliquez sur le bouton ci-dessous pour confirmer votre adresse email et activer votre compte Homee-z.'
      : "Merci d'avoir créé votre compte Homee-z. Cliquez sur le bouton ci-dessous pour activer votre accès et rejoindre votre foyer.";

    const footnote = params.isResend
      ? "Si vous n'êtes pas à l'origine de cette demande, vous pouvez ignorer cet email."
      : "Si vous n'avez pas créé de compte Homee-z, vous pouvez ignorer cet email.";

    await this.mailSender.sendMail({
      to: params.to,
      subject: 'Confirmez votre adresse email Homee-z',
      html: renderHomeezEmail({
        preheader: params.isResend
          ? 'Confirmez votre adresse email pour activer votre compte.'
          : 'Activez votre compte Homee-z en un clic.',
        title: 'Confirmez votre adresse email',
        greeting: `Bonjour ${params.firstName},`,
        paragraphs: [paragraph],
        ctaLabel: 'Confirmer mon adresse email',
        ctaUrl: params.verificationUrl,
        footnote,
      }),
    });
  }

  async sendMagicLink(params: {
    to: string;
    firstName: string;
    magicLinkUrl: string;
    code: string;
  }): Promise<void> {
    await this.mailSender.sendMail({
      to: params.to,
      subject: 'Connexion à votre espace Homee-z',
      html: renderHomeezEmail({
        preheader: `Votre code de connexion Homee-z : ${params.code}`,
        title: 'Connexion à votre espace Homee-z',
        greeting: `Bonjour ${params.firstName},`,
        paragraphs: [
          'Saisissez ce code à usage unique sur votre navigateur, ou cliquez directement sur le bouton ci-dessous pour vous connecter (valable 15 minutes) :',
        ],
        code: params.code,
        codeLabel: 'Code à saisir sur votre navigateur',
        ctaLabel: 'Me connecter à Homee-z',
        ctaUrl: params.magicLinkUrl,
        footnote:
          "Si vous n'êtes pas à l'origine de cette demande, vous pouvez ignorer cet email en toute sécurité.",
      }),
    });
  }

  async sendPasswordReset(params: {
    to: string;
    firstName: string;
    resetPasswordUrl: string;
  }): Promise<void> {
    await this.mailSender.sendMail({
      to: params.to,
      subject: 'Réinitialisation de votre mot de passe Homee-z',
      html: renderHomeezEmail({
        preheader: 'Réinitialisez votre mot de passe Homee-z (valable 15 minutes).',
        title: 'Réinitialisez votre mot de passe',
        greeting: `Bonjour ${params.firstName},`,
        paragraphs: [
          'Vous avez demandé la réinitialisation de votre mot de passe sur Homee-z. Cliquez sur le bouton ci-dessous pour en choisir un nouveau (valable 15 minutes).',
        ],
        ctaLabel: 'Réinitialiser mon mot de passe',
        ctaUrl: params.resetPasswordUrl,
        footnote:
          "Si vous n'êtes pas à l'origine de cette demande, vous pouvez ignorer cet email en toute sécurité : votre mot de passe actuel reste inchangé.",
      }),
    });
  }

  async sendPasswordChangedAlert(params: {
    to: string;
    firstName: string;
    source: 'reset' | 'settings';
  }): Promise<void> {
    const paragraphs =
      params.source === 'reset'
        ? [
            'Votre mot de passe Homee-z a bien été modifié suite à votre demande de réinitialisation.',
            'Toutes vos autres sessions actives ont été déconnectées par mesure de sécurité.',
          ]
        : [
            'Votre mot de passe Homee-z a été modifié avec succès depuis vos paramètres de sécurité.',
          ];

    await this.mailSender.sendMail({
      to: params.to,
      subject: 'Alerte sécurité : Votre mot de passe a été modifié',
      html: renderHomeezEmail({
        preheader:
          params.source === 'reset'
            ? 'Votre mot de passe Homee-z a été réinitialisé.'
            : 'Votre mot de passe Homee-z a été modifié.',
        title: 'Votre mot de passe a été modifié',
        greeting: `Bonjour ${params.firstName},`,
        paragraphs,
        footnote:
          "Si vous n'êtes pas à l'origine de ce changement, sécurisez votre compte immédiatement en réinitialisant votre mot de passe.",
      }),
    });
  }

  async sendTwoFactorEnabledAlert(params: {
    to: string;
    firstName: string;
  }): Promise<void> {
    await this.mailSender.sendMail({
      to: params.to,
      subject: 'Alerte sécurité : Double authentification activée',
      html: renderHomeezEmail({
        preheader: 'La double authentification (2FA) est maintenant active.',
        title: 'Double authentification activée',
        greeting: `Bonjour ${params.firstName},`,
        paragraphs: [
          'La double authentification (2FA) vient d’être activée sur votre compte Homee-z.',
          'Un code de vérification à 6 chiffres vous sera désormais demandé lors de vos connexions par mot de passe.',
        ],
        footnote:
          "Si vous n'êtes pas à l'origine de cette activation, vérifiez vos sessions actives et modifiez votre mot de passe sans attendre.",
      }),
    });
  }
}

