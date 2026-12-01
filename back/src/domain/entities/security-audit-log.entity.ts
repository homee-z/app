export type SecurityAction =
  | 'LOGIN_SUCCESS'
  | 'LOGIN_FAILED'
  | 'LOGOUT'
  | '2FA_ENABLED'
  | '2FA_DISABLED'
  | 'PASSWORD_RESET_REQUESTED'
  | 'PASSWORD_RESET_COMPLETED'
  | 'PASSWORD_CHANGED'
  | 'GOOGLE_LINKED'
  | 'GOOGLE_UNLINKED'
  | 'SESSION_REVOKED'
  | 'ALL_OTHER_SESSIONS_REVOKED';

export interface SecurityAuditLogProps {
  id: string;
  userId: string;
  action: SecurityAction;
  ipAddress: string;
  userAgent: string;
  createdAt?: Date;
}

export class SecurityAuditLog {
  public readonly id: string;
  public readonly userId: string;
  public readonly action: SecurityAction;
  public readonly ipAddress: string;
  public readonly userAgent: string;
  public readonly createdAt: Date;

  constructor(props: SecurityAuditLogProps) {
    this.id = props.id;
    this.userId = props.userId;
    this.action = props.action;
    this.ipAddress = props.ipAddress;
    this.userAgent = props.userAgent;
    this.createdAt = props.createdAt ?? new Date();
  }
}

