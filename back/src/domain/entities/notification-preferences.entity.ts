export interface NotificationPreferencesProps {
  userId: string;
  weeklySummary: boolean;
  pushEnabled: boolean;
  choreReminders: boolean;
}

export type NotificationPreferencesChanges = Partial<
  Omit<NotificationPreferencesProps, 'userId'>
>;

export class NotificationPreferences {
  public readonly userId: string;
  public weeklySummary: boolean;
  public pushEnabled: boolean;
  public choreReminders: boolean;

  constructor(props: NotificationPreferencesProps) {
    this.userId = props.userId;
    this.weeklySummary = props.weeklySummary;
    this.pushEnabled = props.pushEnabled;
    this.choreReminders = props.choreReminders;
  }

  static defaults(userId: string): NotificationPreferences {
    return new NotificationPreferences({
      userId,
      weeklySummary: true,
      pushEnabled: false,
      choreReminders: true,
    });
  }

  apply(changes: NotificationPreferencesChanges): void {
    if (changes.weeklySummary !== undefined) {
      this.weeklySummary = changes.weeklySummary;
    }
    if (changes.pushEnabled !== undefined) {
      this.pushEnabled = changes.pushEnabled;
    }
    if (changes.choreReminders !== undefined) {
      this.choreReminders = changes.choreReminders;
    }
  }
}
