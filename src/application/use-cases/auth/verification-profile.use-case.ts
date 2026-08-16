import { IIdentityProvider } from '../../interfaces/identity-provider.interface';
import { IUserProfileRepository } from '../../../domain/repositories/user-profile.repository.interface';
import { IAuditLogRepository } from '../../../domain/repositories/audit-log.repository.interface';
import { AuditLog } from '../../../domain/entities/audit-log.entity';
import { UserStatus, AuditAction } from '../../../domain/enums';
import { UserNotFoundError } from '../../../shared/errors/app.error';
import { UserResponseDto } from '../../dto';

export class VerifyEmailUseCase {
  constructor(
    private readonly identityProvider: IIdentityProvider,
    private readonly userProfileRepository: IUserProfileRepository,
    private readonly auditLogRepository: IAuditLogRepository
  ) {}

  public async execute(keycloakUserId: string, ipAddress?: string, userAgent?: string): Promise<void> {
    const profile = await this.userProfileRepository.findByKeycloakUserId(keycloakUserId);
    if (!profile) {
      throw new UserNotFoundError('User profile not found');
    }

    await this.identityProvider.verifyEmail(keycloakUserId);

    profile.activate();
    await this.userProfileRepository.update(profile);

    await this.auditLogRepository.save(
      new AuditLog({
        userId: profile.id,
        action: AuditAction.EMAIL_VERIFIED,
        resource: 'UserProfile',
        resourceId: profile.id,
        ipAddress,
        userAgent,
      })
    );
  }
}

export class ResendVerificationUseCase {
  constructor(
    private readonly identityProvider: IIdentityProvider,
    private readonly userProfileRepository: IUserProfileRepository
  ) {}

  public async execute(keycloakUserId: string): Promise<void> {
    const profile = await this.userProfileRepository.findByKeycloakUserId(keycloakUserId);
    if (!profile) {
      throw new UserNotFoundError('User profile not found');
    }

    await this.identityProvider.sendVerificationEmail(keycloakUserId);
  }
}

export class GetUserProfileUseCase {
  constructor(
    private readonly userProfileRepository: IUserProfileRepository,
    private readonly roleProvider: any
  ) {}

  public async execute(keycloakUserId: string): Promise<UserResponseDto> {
    const profile = await this.userProfileRepository.findByKeycloakUserId(keycloakUserId);
    if (!profile) {
      throw new UserNotFoundError('User profile not found');
    }

    const roles = await this.roleProvider.getUserRoles(keycloakUserId);

    return {
      id: profile.id!,
      keycloakUserId: profile.keycloakUserId,
      firstName: profile.firstName,
      lastName: profile.lastName,
      email: profile.email.getValue(),
      phone: profile.phone.getValue(),
      userType: profile.userType,
      status: profile.status,
      roles,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt,
    };
  }
}
