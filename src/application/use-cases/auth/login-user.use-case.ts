import { LoginDto } from '../../dto';
import { TokenResponse, IIdentityProvider } from '../../interfaces/identity-provider.interface';
import { IUserProfileRepository } from '../../../domain/repositories/user-profile.repository.interface';
import { IAuditLogRepository } from '../../../domain/repositories/audit-log.repository.interface';
import { AuditLog } from '../../../domain/entities/audit-log.entity';
import { UserStatus, AuditAction } from '../../../domain/enums';
import { InvalidCredentialsError, UserInactiveError } from '../../../shared/errors/app.error';

export class LoginUserUseCase {
  constructor(
    private readonly identityProvider: IIdentityProvider,
    private readonly userProfileRepository: IUserProfileRepository,
    private readonly auditLogRepository: IAuditLogRepository
  ) {}

  public async execute(dto: LoginDto): Promise<{ tokens: TokenResponse; userProfile?: any }> {
    let tokens: TokenResponse;
    try {
      tokens = await this.identityProvider.login(dto.username, dto.password);
    } catch (error) {
      await this.auditLogRepository.save(
        new AuditLog({
          action: AuditAction.LOGIN_FAILED,
          resource: 'Auth',
          ipAddress: dto.ipAddress,
          userAgent: dto.userAgent,
          metadata: { username: dto.username, reason: 'Invalid credentials or Keycloak rejection' },
        })
      );
      throw new InvalidCredentialsError('Invalid username or password');
    }

    // Retrieve corresponding DB profile
    const userProfile = await this.userProfileRepository.findByEmail(dto.username);
    if (userProfile) {
      if (userProfile.status === UserStatus.SUSPENDED || userProfile.status === UserStatus.INACTIVE) {
        throw new UserInactiveError(`Account status is ${userProfile.status}`);
      }

      await this.auditLogRepository.save(
        new AuditLog({
          userId: userProfile.id,
          action: AuditAction.LOGIN_SUCCESS,
          resource: 'Auth',
          resourceId: userProfile.id,
          ipAddress: dto.ipAddress,
          userAgent: dto.userAgent,
          metadata: { keycloakUserId: userProfile.keycloakUserId },
        })
      );
    }

    return {
      tokens,
      userProfile: userProfile
        ? {
            id: userProfile.id,
            keycloakUserId: userProfile.keycloakUserId,
            email: userProfile.email.getValue(),
            firstName: userProfile.firstName,
            lastName: userProfile.lastName,
            userType: userProfile.userType,
            status: userProfile.status,
          }
        : undefined,
    };
  }
}
