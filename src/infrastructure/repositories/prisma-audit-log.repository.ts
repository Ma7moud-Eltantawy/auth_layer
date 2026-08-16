import { PrismaClient } from '@prisma/client';
import { IAuditLogRepository, AuditLogFilter } from '../../domain/repositories/audit-log.repository.interface';
import { AuditLog } from '../../domain/entities/audit-log.entity';

export class PrismaAuditLogRepository implements IAuditLogRepository {
  constructor(private readonly prisma: PrismaClient) {}

  public async save(auditLog: AuditLog): Promise<AuditLog> {
    const record = await this.prisma.auditLog.create({
      data: {
        userId: auditLog.userId,
        action: auditLog.action,
        resource: auditLog.resource,
        resourceId: auditLog.resourceId,
        ipAddress: auditLog.ipAddress,
        userAgent: auditLog.userAgent,
        metadata: auditLog.metadata || undefined,
      },
    });

    return new AuditLog({
      id: record.id,
      userId: record.userId,
      action: record.action,
      resource: record.resource,
      resourceId: record.resourceId,
      ipAddress: record.ipAddress,
      userAgent: record.userAgent,
      metadata: record.metadata as any,
      createdAt: record.createdAt,
    });
  }

  public async findMany(filter: AuditLogFilter = {}): Promise<{ logs: AuditLog[]; total: number }> {
    const where: any = {};
    if (filter.userId) where.userId = filter.userId;
    if (filter.action) where.action = filter.action;
    if (filter.startDate || filter.endDate) {
      where.createdAt = {};
      if (filter.startDate) where.createdAt.gte = filter.startDate;
      if (filter.endDate) where.createdAt.lte = filter.endDate;
    }

    const [total, records] = await Promise.all([
      this.prisma.auditLog.count({ where }),
      this.prisma.auditLog.findMany({
        where,
        skip: filter.skip || 0,
        take: filter.take || 50,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      logs: records.map(
        (r) =>
          new AuditLog({
            id: r.id,
            userId: r.userId,
            action: r.action,
            resource: r.resource,
            resourceId: r.resourceId,
            ipAddress: r.ipAddress,
            userAgent: r.userAgent,
            metadata: r.metadata as any,
            createdAt: r.createdAt,
          })
      ),
      total,
    };
  }
}
