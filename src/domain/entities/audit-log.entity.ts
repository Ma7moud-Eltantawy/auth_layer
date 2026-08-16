import { AuditAction } from '../enums';

export interface AuditLogProps {
  id?: string;
  userId?: string | null;
  action: AuditAction | string;
  resource: string;
  resourceId?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  metadata?: Record<string, any> | null;
  createdAt?: Date;
}

export class AuditLog {
  public readonly id?: string;
  public readonly userId?: string | null;
  public readonly action: AuditAction | string;
  public readonly resource: string;
  public readonly resourceId?: string | null;
  public readonly ipAddress?: string | null;
  public readonly userAgent?: string | null;
  public readonly metadata?: Record<string, any> | null;
  public readonly createdAt: Date;

  constructor(props: AuditLogProps) {
    this.id = props.id;
    this.userId = props.userId || null;
    this.action = props.action;
    this.resource = props.resource;
    this.resourceId = props.resourceId || null;
    this.ipAddress = props.ipAddress || null;
    this.userAgent = props.userAgent || null;
    this.metadata = props.metadata || null;
    this.createdAt = props.createdAt || new Date();
  }
}
