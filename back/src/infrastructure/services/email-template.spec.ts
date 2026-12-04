import { renderHomeezEmail } from './email-template';

describe('renderHomeezEmail', () => {
  it('renders Homee-z brand tokens, decorative bubbles, escaped fields, code and CTA', () => {
    const html = renderHomeezEmail({
      preheader: 'Code 123456',
      title: 'Connexion à <Homee-z>',
      greeting: 'Bonjour <Karen>,',
      paragraphs: ['Premier paragraphe & test.'],
      code: '123456',
      ctaLabel: 'Me connecter',
      ctaUrl: 'https://home-ez.app/auth/verify?token=abc',
      footnote: 'Expire dans 15 minutes.',
    });

    expect(html).toContain('#c1622a');
    expect(html).toContain('radial-gradient');
    expect(html).toContain('Connexion à &lt;Homee-z&gt;');
    expect(html).toContain('Bonjour &lt;Karen&gt;,');
    expect(html).toContain('Premier paragraphe &amp; test.');
    expect(html).toContain('123456');
    expect(html).toContain('https://home-ez.app/auth/verify?token=abc');
    expect(html).toContain('Me connecter');
    expect(html).toContain('Expire dans 15 minutes.');
    expect(html).toContain('L’équipe Homee-z');
  });
});
