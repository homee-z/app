import { ApproveMemberUsecase } from './approve-member.usecase';
import { DomainError } from '../../../domain/errors/domain.error';
import { ForbiddenError } from '../../../domain/errors/forbidden.error';
import { NotFoundError } from '../../../domain/errors/not-found.error';
import { NotifyUserUsecase } from '../notifications/notify-user.usecase';
import { householdsTestSetup } from '../../../../test/households.fixtures';

describe('ApproveMemberUsecase', () => {
  const setup = async () => {
    const t = householdsTestSetup();
    await t.addHousehold('admin', 'h1');
    await t.addMember('h1', 'u2');
    await t.addMember('h1', 'u3', 'member', 'pending');
    const notifyUser = { execute: jest.fn().mockResolvedValue(undefined) };
    return {
      ...t,
      notifyUser,
      approve: new ApproveMemberUsecase(
        t.members,
        t.households,
        notifyUser as unknown as NotifyUserUsecase,
      ),
    };
  };

  it('un admin valide une demande', async () => {
    const t = await setup();
    await t.approve.execute('admin', 'h1', 'u3');
    expect((await t.members.findOne('h1', 'u3'))?.isActive()).toBe(true);
  });

  it('une première adhésion validée devient le foyer par défaut', async () => {
    const t = await setup();
    await t.approve.execute('admin', 'h1', 'u3');
    expect((await t.members.findOne('h1', 'u3'))?.isDefault).toBe(true);
  });

  it('le foyer par défaut existant est conservé', async () => {
    const t = await setup();
    await t.addHousehold('u3', 'h2', 'XYZ234');
    await t.members.setDefault('u3', 'h2');

    await t.approve.execute('admin', 'h1', 'u3');

    expect((await t.members.findOne('h1', 'u3'))?.isDefault).toBe(false);
    expect((await t.members.findOne('h2', 'u3'))?.isDefault).toBe(true);
  });

  it('valider un membre déjà actif : 400', async () => {
    const t = await setup();
    await expect(t.approve.execute('admin', 'h1', 'u2')).rejects.toThrow(
      DomainError,
    );
  });

  it('membre non admin : 403, non-membre : 404', async () => {
    const t = await setup();
    await expect(t.approve.execute('u2', 'h1', 'u3')).rejects.toThrow(
      ForbiddenError,
    );
    await expect(t.approve.execute('inconnu', 'h1', 'u3')).rejects.toThrow(
      NotFoundError,
    );
    expect((await t.members.findOne('h1', 'u3'))?.isPending()).toBe(true);
  });

  it('cible inconnue : 404', async () => {
    const t = await setup();
    await expect(t.approve.execute('admin', 'h1', 'u9')).rejects.toThrow(
      NotFoundError,
    );
  });

  it('notifie le nouveau membre une fois sa demande acceptée', async () => {
    const t = await setup();
    await t.approve.execute('admin', 'h1', 'u3');

    expect(t.notifyUser.execute).toHaveBeenCalledTimes(1);
    expect(t.notifyUser.execute).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'u3',
        payload: expect.objectContaining({
          body: expect.stringContaining('Foyer test'),
        }),
      }),
    );
  });

  it('valide quand même la demande si la notification échoue', async () => {
    const t = await setup();
    t.notifyUser.execute.mockRejectedValue(new Error('push failed'));

    await t.approve.execute('admin', 'h1', 'u3');

    expect((await t.members.findOne('h1', 'u3'))?.isActive()).toBe(true);
  });
});
