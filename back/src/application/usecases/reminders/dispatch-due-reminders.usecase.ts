import { HouseholdMemberRepositoryInterface } from '../../repositories/household-member.repository.interface';
import { ReminderRepositoryInterface } from '../../repositories/reminder.repository.interface';
import { ReminderNotifierInterface } from '../../services/reminder-notifier.interface';

export const DISPATCH_BATCH_SIZE = 100;

export interface DispatchDueRemindersResult {
  sent: number;
  failed: number;
}

// Lancé chaque minute par le planificateur : envoie les rappels arrivés à échéance.
export class DispatchDueRemindersUseCase {
  constructor(
    private readonly reminderRepository: ReminderRepositoryInterface,
    private readonly householdMemberRepository: HouseholdMemberRepositoryInterface,
    private readonly notifier: ReminderNotifierInterface,
    private readonly now: () => Date = () => new Date(),
  ) {}

  public async execute(): Promise<DispatchDueRemindersResult> {
    const now = this.now();
    const due = await this.reminderRepository.findDue(now, DISPATCH_BATCH_SIZE);
    const activeMembers = new Map<string, Set<string>>();
    const result: DispatchDueRemindersResult = { sent: 0, failed: 0 };

    for (const reminder of due) {
      let members = activeMembers.get(reminder.householdId);
      if (!members) {
        members = new Set(
          (
            await this.householdMemberRepository.findByHousehold(
              reminder.householdId,
            )
          )
            .filter((m) => m.isActive() && m.role !== 'guest')
            .map((m) => m.userId),
        );
        activeMembers.set(reminder.householdId, members);
      }

      // Un destinataire qui a quitté le foyer ou qui est passé invité n'est plus notifié.
      const recipientIds = reminder.recipientIds.filter((id) =>
        members.has(id),
      );

      if (recipientIds.length > 0) {
        try {
          await this.notifier.notify({
            reminderId: reminder.id,
            householdId: reminder.householdId,
            title: reminder.title,
            recipientIds,
          });
          result.sent++;
        } catch {
          // On n'insiste pas : sinon le même rappel serait renvoyé chaque minute.
          result.failed++;
        }
      }

      reminder.markSent(now);
      await this.reminderRepository.update(reminder);
    }

    return result;
  }
}
