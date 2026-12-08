import { SendContactMessageUseCase } from './send-contact-message.usecase';
import { IMailSender } from '../../services/mail-sender.interface';

describe('SendContactMessageUseCase', () => {
  it('escapes HTML and sends the contact email to the configured recipient', async () => {
    const sendMail = jest.fn().mockResolvedValue(undefined);
    const mailSender: IMailSender = { sendMail };
    const useCase = new SendContactMessageUseCase(
      mailSender,
      'contact@home-ez.app',
    );

    await useCase.execute({
      name: 'Alice <script>',
      email: 'alice@example.com',
      subject: 'Question générale',
      message: 'Bonjour,\n<b>test</b> message.',
    });

    expect(sendMail).toHaveBeenCalledTimes(1);
    const arg = sendMail.mock.calls[0][0];
    expect(arg.to).toBe('contact@home-ez.app');
    expect(arg.subject).toBe("[Homee'z Contact] Question générale — Alice <script>");
    expect(arg.html).toContain('Alice &lt;script&gt;');
    expect(arg.html).toContain('&lt;b&gt;test&lt;/b&gt;');
    expect(arg.html).toContain('<br />');
  });
});

