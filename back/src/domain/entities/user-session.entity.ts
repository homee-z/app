export interface UserSessionProps {
  id: string;
  userId: string;
  userAgent: string;
  ipAddress: string;
  isRevoked?: boolean;
  createdAt?: Date;
  lastActiveAt?: Date;
}

export class UserSession {
  public readonly id: string;
  public readonly userId: string;
  public readonly userAgent: string;
  public readonly ipAddress: string;
  public isRevoked: boolean;
  public readonly createdAt: Date;
  public lastActiveAt: Date;

  constructor(props: UserSessionProps) {
    this.id = props.id;
    this.userId = props.userId;
    this.userAgent = props.userAgent;
    this.ipAddress = props.ipAddress;
    this.isRevoked = props.isRevoked ?? false;
    this.createdAt = props.createdAt ?? new Date();
    this.lastActiveAt = props.lastActiveAt ?? new Date();
  }

  public revoke(): void {
    this.isRevoked = true;
  }

  public updateActivity(): void {
    this.lastActiveAt = new Date();
  }

  public isActive(): boolean {
    return !this.isRevoked;
  }
}

