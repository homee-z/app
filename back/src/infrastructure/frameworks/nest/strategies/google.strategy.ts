import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, VerifyCallback, Profile } from 'passport-google-oauth20';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor() {
    const isProd = process.env.NODE_ENV === 'production';
    const clientID = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

    if (isProd && (!clientID || !clientSecret)) {
      throw new Error(
        'Variables d environnement GOOGLE_CLIENT_ID et GOOGLE_CLIENT_SECRET requises en production.',
      );
    }

    super({
      clientID: clientID || 'google-client-id-dev-placeholder',
      clientSecret: clientSecret || 'google-client-secret-dev-placeholder',
      callbackURL:
        process.env.GOOGLE_CALLBACK_URL ||
        'http://localhost:3001/auth/google/callback',
      scope: ['email', 'profile'],
    });
  }

  async validate(
    _accessToken: string,
    _refreshToken: string,
    profile: Profile,
    done: VerifyCallback,
  ): Promise<any> {
    const { name, emails, photos } = profile;
    const primaryEmail = emails?.[0] as
      | { value?: string; verified?: boolean }
      | undefined;
    const jsonEmailVerified = (profile as { _json?: { email_verified?: boolean } })
      ._json?.email_verified;
    const isEmailVerified =
      primaryEmail?.verified === true || jsonEmailVerified === true;

    if (!profile.id || !primaryEmail?.value || !isEmailVerified) {
      return done(
        new UnauthorizedException('Adresse email Google non vérifiée'),
        false,
      );
    }

    const user = {
      googleId: profile.id,
      email: primaryEmail.value,
      firstName: name?.givenName ?? '',
      lastName: name?.familyName ?? '',
      avatarUrl: photos?.[0]?.value ?? null,
    };
    done(null, user);
  }
}

