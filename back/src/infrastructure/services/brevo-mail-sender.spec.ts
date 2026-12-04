import { ConfigService } from '@nestjs/config';
import { BrevoMailSender, parseBrevoSender } from './brevo-mail-sender';

describe('parseBrevoSender', () => {
  it('parses quoted name and email', () => {
    expect(parseBrevoSender('"Homee-z" <noreply@home-ez.app>')).toEqual({
      name: 'Homee-z',
      email: 'noreply@home-ez.app',
    });
  });

  it('parses unquoted name and email', () => {
    expect(parseBrevoSender('Homee-z Support <support@home-ez.app>')).toEqual({
      name: 'Homee-z Support',
      email: 'support@home-ez.app',
    });
  });

  it('parses plain email address with default name', () => {
    expect(parseBrevoSender('noreply@home-ez.app')).toEqual({
      name: 'Homee-z',
      email: 'noreply@home-ez.app',
    });
  });

  it('falls back to default sender when empty', () => {
    expect(parseBrevoSender('')).toEqual({
      name: 'Homee-z',
      email: 'noreply@home-ez.app',
    });
  });
});

describe('BrevoMailSender', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  const makeConfig = (values: Record<string, string | undefined>) =>
    ({
      get: (key: string) => values[key],
    }) as unknown as ConfigService;

  it('throws when BREVO_API_KEY is missing', () => {
    expect(() => new BrevoMailSender(makeConfig({}))).toThrow(
      'BREVO_API_KEY is required when using BrevoMailSender',
    );
  });

  it('sends transactional email via Brevo HTTP API', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      status: 201,
    } as Response);
    global.fetch = fetchMock;

    const sender = new BrevoMailSender(
      makeConfig({
        BREVO_API_KEY: 'test-brevo-key',
        MAIL_FROM: '"Homee-z" <contact@homeez.fr>',
      }),
    );

    await sender.sendMail({
      to: 'user@example.com',
      subject: 'Confirmation',
      html: '<p>Bonjour</p>',
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.brevo.com/v3/smtp/email');
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({
      accept: 'application/json',
      'content-type': 'application/json',
      'api-key': 'test-brevo-key',
    });
    expect(JSON.parse(init.body)).toEqual({
      sender: { name: 'Homee-z', email: 'contact@homeez.fr' },
      to: [{ email: 'user@example.com' }],
      subject: 'Confirmation',
      htmlContent: '<p>Bonjour</p>',
    });
  });

  it('throws when Brevo API returns a non-ok status', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: false,
      status: 401,
      statusText: 'Unauthorized',
      text: async () => '{"message":"Key not found"}',
    } as Response);
    global.fetch = fetchMock;

    const sender = new BrevoMailSender(
      makeConfig({
        BREVO_API_KEY: 'bad-key',
      }),
    );

    await expect(
      sender.sendMail({
        to: 'user@example.com',
        subject: 'Confirmation',
        html: '<p>Bonjour</p>',
      }),
    ).rejects.toThrow('Brevo email delivery failed with status 401');
  });
});

