import { ForgotPasswordDto, ResetPasswordDto } from '../../dto';
import { IIdentityProvider } from '../../interfaces/identity-provider.interface';
import { IUserProfileRepository } from '../../../domain/repositories/user-profile.repository.interface';
import { IAuditLogRepository } from '../../../domain/repositories/audit-log.repository.interface';
import { AuditLog } from '../../../domain/entities/audit-log.entity';
import { AuditAction } from '../../../domain/enums';
import { UserNotFoundError } from '../../../shared/errors/app.error';

export class ForgotPasswordUseCase {
  constructor(
    private readonly identityProvider: IIdentityProvider,
    private readonly userProfileRepository: IUserProfileRepository,
    private readonly auditLogRepository: IAuditLogRepository
  ) {}

  public async execute(dto: ForgotPasswordDto): Promise<void> {
    const profile = await this.userProfileRepository.findByEmail(dto.email);
    if (!profile) {
      // Return gracefully to prevent email enumeration attacks
      return;
    }

    await this.identityProvider.sendPasswordResetEmail(profile.keycloakUserId);

    await this.auditLogRepository.save(
      new AuditLog({
        userId: profile.id,
        action: AuditAction.PASSWORD_RESET_REQUESTED,
        resource: 'Auth',
        resourceId: profile.id,
        ipAddress: dto.ipAddress,
        userAgent: dto.userAgent,
      })
    );
  }
}

export class ResetPasswordUseCase {
  constructor(
    private readonly identityProvider: IIdentityProvider,
    private readonly userProfileRepository: IUserProfileRepository,
    private readonly auditLogRepository: IAuditLogRepository
  ) {}

  public async execute(dto: ResetPasswordDto): Promise<void> {
    const profile = await this.userProfileRepository.findById(dto.userId);
    if (!profile) {
      throw new UserNotFoundError('User profile not found');
    }

    await this.identityProvider.resetPassword(profile.keycloakUserId, dto.newPassword);

    await this.auditLogRepository.save(
      new AuditLog({
        userId: profile.id,
        action: AuditAction.PASSWORD_RESET_COMPLETED,
        resource: 'Auth',
        resourceId: profile.id,
        ipAddress: dto.ipAddress,
        userAgent: dto.userAgent,
      })
    );
  }
}
