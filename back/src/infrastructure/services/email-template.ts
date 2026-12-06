import { escapeHtml } from '../../domain/utils/html-escape';

export interface HomeezEmailOptions {
  preheader?: string;
  title: string;
  greeting?: string;
  paragraphs: string[];
  code?: string;
  codeLabel?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  afterCtaParagraphs?: string[];
  footnote?: string;
}

/**
 * Renders a responsive, minimal email template inspired by clean transactional
 * layouts: #ffffff canvas with subtle Homee-z top-right decorative warm bubbles
 * (scaled for both desktop and mobile), Plus Jakarta Sans heading, greeting,
 * full-width #c1622a CTA, optional 6-digit code, signature, divider, and footer.
 */
export function renderHomeezEmail(options: HomeezEmailOptions): string {
  const safeTitle = escapeHtml(options.title);
  const safePreheader = options.preheader ? escapeHtml(options.preheader) : '';

  const greetingHtml = options.greeting
    ? `<p style="margin: 0 0 12px 0; color: #25291f; font-size: 15.5px; line-height: 1.6;">${escapeHtml(options.greeting)}</p>`
    : '';

  const paragraphsHtml = options.paragraphs
    .map(
      (text, idx) =>
        `<p style="margin: ${idx === 0 ? '0' : '12px'} 0 0 0; color: #6b6459; font-size: 15.5px; line-height: 1.65;">${escapeHtml(text)}</p>`,
    )
    .join('\n');

  const codeHtml = options.code
    ? `<div class="hz-code-box" style="margin: 22px 0 0 0; background-color: #faf9f6; border-radius: 12px; padding: 16px 16px; text-align: center;">
        <div style="font-size: 11.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #8a8577; margin: 0 0 6px 0;">
          ${escapeHtml(options.codeLabel ?? 'Votre code à usage unique')}
        </div>
        <div class="hz-code-digits" style="font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 28px; font-weight: 800; letter-spacing: 0.24em; padding-left: 0.24em; color: #20241b; line-height: 1.2; white-space: nowrap;">
          ${escapeHtml(options.code.trim())}
        </div>
      </div>`
    : '';

  const safeUrl = options.ctaUrl ? escapeHtml(options.ctaUrl) : '';
  const ctaHtml =
    options.ctaLabel && safeUrl
      ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin: 22px 0 0 0;">
          <tr>
            <td align="center">
              <a href="${safeUrl}" style="display: block; width: 100%; box-sizing: border-box; background-color: #c1622a; color: #ffffff; font-size: 15.5px; font-weight: 700; text-decoration: none; padding: 14px 20px; border-radius: 10px; text-align: center;">
                ${escapeHtml(options.ctaLabel)}
              </a>
            </td>
          </tr>
        </table>`
      : '';

  const afterCtaHtml = (options.afterCtaParagraphs ?? [])
    .map(
      (text) =>
        `<p style="margin: 18px 0 0 0; color: #6b6459; font-size: 14.5px; line-height: 1.6;">${escapeHtml(text)}</p>`,
    )
    .join('\n');

  const footnoteHtml = options.footnote
    ? `<p style="margin: 18px 0 0 0; color: #6b6459; font-size: 14.5px; line-height: 1.6;">
        ${escapeHtml(options.footnote)}
      </p>`
    : '';

  const fallbackLinkHtml = safeUrl
    ? `<p style="margin: 14px 0 0 0; color: #8a8577; font-size: 11.5px; line-height: 1.5; word-break: break-all;">
        Si le bouton ne fonctionne pas, copiez ce lien :<br />
        <a href="${safeUrl}" style="color: #a9501f; text-decoration: underline;">${safeUrl}</a>
      </p>`
    : '';

  const bgDecoration = [
    'background-color: #ffffff',
    'background-image: radial-gradient(circle at 100% 0%, #f8e9e1 0%, #f8e9e1 115px, transparent 116px), radial-gradient(circle at 92% 14%, #f5e0d5 0%, #f5e0d5 62px, transparent 63px)',
    'background-repeat: no-repeat',
  ].join('; ');

  return `<!DOCTYPE html>
<html lang="fr">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="x-apple-disable-message-reformatting" />
    <meta name="color-scheme" content="light" />
    <meta name="supported-color-schemes" content="light" />
    <title>${safeTitle}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=Plus+Jakarta+Sans:wght@700;800&display=swap" />
    <style>
      @media only screen and (max-width: 600px) {
        .hz-bg {
          background-image: radial-gradient(circle at 100% 0%, #f8e9e1 0%, #f8e9e1 88px, transparent 89px), radial-gradient(circle at 94% 12%, #f5e0d5 0%, #f5e0d5 46px, transparent 47px) !important;
        }
        .hz-wrap {
          padding: 28px 18px 36px 18px !important;
        }
        .hz-title {
          font-size: 24px !important;
          margin-bottom: 16px !important;
        }
        .hz-code-digits {
          font-size: 24px !important;
          letter-spacing: 0.2em !important;
          padding-left: 0.2em !important;
        }
      }
    </style>
  </head>
  <body style="margin: 0; padding: 0; background-color: #ffffff; font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; color: #20241b; -webkit-text-size-adjust: 100%;">
    ${safePreheader ? `<div style="display: none; max-height: 0; overflow: hidden; opacity: 0;">${safePreheader}</div>` : ''}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="hz-bg" style="${bgDecoration}">
      <tr>
        <td align="center" class="hz-wrap" style="padding: 36px 24px 44px 24px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 500px; text-align: left;">
            <tr>
              <td style="padding: 0 0 24px 0;">
                <span style="font-family: 'Plus Jakarta Sans', Inter, -apple-system, sans-serif; font-size: 24px; font-weight: 800; letter-spacing: -0.02em; color: #25291f;">
                  home<span style="color: #c1622a;">ez</span>
                </span>
              </td>
            </tr>
            <tr>
              <td>
                <h1 class="hz-title" style="margin: 0 0 18px 0; font-family: 'Plus Jakarta Sans', Inter, -apple-system, sans-serif; font-size: 28px; font-weight: 800; line-height: 1.2; color: #20241b;">
                  ${safeTitle}
                </h1>
                ${greetingHtml}
                ${paragraphsHtml}
                ${codeHtml}
                ${ctaHtml}
                ${afterCtaHtml}
                ${footnoteHtml}
                <p style="margin: 22px 0 0 0; font-size: 14.5px; font-weight: 700; color: #20241b;">
                  L’équipe Homee-z
                </p>
                <div style="margin: 24px 0 20px 0; border-top: 1.5px solid #20241b;"></div>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td valign="top" style="width: 68px; padding-right: 14px;">
                      <span style="font-family: 'Plus Jakarta Sans', Inter, -apple-system, sans-serif; font-size: 17px; font-weight: 800; letter-spacing: -0.02em; color: #25291f; white-space: nowrap;">
                        home<span style="color: #c1622a;">ez</span>
                      </span>
                    </td>
                    <td valign="top" style="font-size: 12.5px; line-height: 1.65; color: #8a8577;">
                      <div>Organisez votre foyer, ensemble.</div>
                      <div style="margin-top: 8px;">
                        <a href="https://home-ez.app/cgu" style="color: #8a8577; text-decoration: underline;">Conditions d’utilisation</a>
                        <br />
                        <a href="https://home-ez.app/mentions-legales" style="color: #8a8577; text-decoration: underline;">Mentions légales &amp; confidentialité</a>
                      </div>
                      ${fallbackLinkHtml}
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
