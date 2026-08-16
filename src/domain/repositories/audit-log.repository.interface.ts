import { AuditLog } from '../entities/audit-log.entity';

export interface AuditLogFilter {
  userId?: string;
  action?: string;
  startDate?: Date;
  endDate?: Date;
  skip?: number;
  take?: number;
}

export interface IAuditLogRepository {
  save(auditLog: AuditLog): Promise<AuditLog>;
  findMany(filter?: AuditLogFilter): Promise<{ logs: AuditLog[]; total: number }>;
}
