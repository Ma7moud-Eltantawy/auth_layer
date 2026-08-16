import { LogoutDto } from '../../dto';
import { IIdentityProvider } from '../../interfaces/identity-provider.interface';
import { IAuditLogRepository } from '../../../domain/repositories/audit-log.repository.interface';
import { AuditLog } from '../../../domain/entities/audit-log.entity';
import { AuditAction } from '../../../domain/enums';

export class LogoutUserUseCase {
  constructor(
    private readonly identityProvider: IIdentityProvider,
    private readonly auditLogRepository: IAuditLogRepository
  ) {}

  public async execute(dto: LogoutDto): Promise<void> {
    await this.identityProvider.logout(dto.refreshToken);

    if (dto.userId) {
      await this.auditLogRepository.save(
        new AuditLog({
          userId: dto.userId,
          action: AuditAction.LOGOUT,
          resource: 'Auth',
          ipAddress: dto.ipAddress,
          userAgent: dto.userAgent,
        })
      );
    }
  }
}
