import { RegisterUserDto, UserResponseDto } from '../../dto';
import { IUserProfileRepository } from '../../../domain/repositories/user-profile.repository.interface';
import { IAuditLogRepository } from '../../../domain/repositories/audit-log.repository.interface';
import { IUserIdentityRepository, IRoleProvider } from '../../interfaces/identity-provider.interface';
import { UserProfile } from '../../../domain/entities/user-profile.entity';
import { AuditLog } from '../../../domain/entities/audit-log.entity';
import { Email, PhoneNumber } from '../../../domain/value-objects';
import { UserType, UserStatus, AuditAction } from '../../../domain/enums';
import { ConflictError, InternalServerError } from '../../../shared/errors/app.error';
import { logger } from '../../../shared/utils/logger';

export class RegisterUserUseCase {
  constructor(
    private readonly userProfileRepository: IUserProfileRepository,
    private readonly auditLogRepository: IAuditLogRepository,
    private readonly userIdentityRepository: IUserIdentityRepository,
    private readonly roleProvider: IRoleProvider
  ) {}

  public async execute(dto: RegisterUserDto): Promise<UserResponseDto> {
    const email = new Email(dto.email);
    const phone = new PhoneNumber(dto.phone);

    // 1. Business Rule: Check if email or phone already exists in application database
    const existingByEmail = await this.userProfileRepository.findByEmail(email.getValue());
    if (existingByEmail) {
      throw new ConflictError('A user profile with this email already exists');
    }

    const existingByPhone = await this.userProfileRepository.findByPhone(phone.getValue());
    if (existingByPhone) {
      throw new ConflictError('A user profile with this phone number already exists');
    }

    // 2. Create Identity in Keycloak
    let keycloakUser: any = null;
    try {
      keycloakUser = await this.userIdentityRepository.createIdentity({
        username: email.getValue(),
        email: email.getValue(),
        firstName: dto.firstName,
        lastName: dto.lastName,
        password: dto.password,
        enabled: true,
        emailVerified: false,
        attributes: {
          phone: [phone.getValue()],
          userType: [dto.userType],
        },
      });
    } catch (error: any) {
      logger.error(`Keycloak user identity creation failed: ${error.message}`);
      throw error;
    }

    // 3. Assign Initial Role in Keycloak
    try {
      await this.roleProvider.assignRoleToUser(keycloakUser.id, dto.userType);
    } catch (roleError: any) {
      logger.warn(`Failed to assign role ${dto.userType} in Keycloak during registration: ${roleError.message}`);
    }

    // 4. Save UserProfile in PostgreSQL with Compensation on Failure
    try {
      const userProfile = new UserProfile({
        keycloakUserId: keycloakUser.id,
        firstName: dto.firstName,
        lastName: dto.lastName,
        email,
        phone,
        userType: dto.userType,
        status: UserStatus.PENDING_VERIFICATION,
      });

      const savedProfile = await this.userProfileRepository.save(userProfile);

      // 5. Save Security Audit Log
      await this.auditLogRepository.save(
        new AuditLog({
          userId: savedProfile.id,
          action: AuditAction.USER_REGISTERED,
          resource: 'UserProfile',
          resourceId: savedProfile.id,
          ipAddress: dto.ipAddress,
          userAgent: dto.userAgent,
          metadata: {
            email: email.getValue(),
            userType: dto.userType,
            keycloakUserId: keycloakUser.id,
          },
        })
      );

      return {
        id: savedProfile.id!,
        keycloakUserId: savedProfile.keycloakUserId,
        firstName: savedProfile.firstName,
        lastName: savedProfile.lastName,
        email: savedProfile.email.getValue(),
        phone: savedProfile.phone.getValue(),
        userType: savedProfile.userType,
        status: savedProfile.status,
        roles: [dto.userType],
        createdAt: savedProfile.createdAt,
        updatedAt: savedProfile.updatedAt,
      };
    } catch (dbError: any) {
      logger.error(`PostgreSQL profile creation failed after Keycloak identity creation. Compensating by deleting Keycloak identity ${keycloakUser.id}. Error: ${dbError.message}`);

      // Compensation action: revoke/delete the created Keycloak user
      try {
        await this.userIdentityRepository.deleteIdentity(keycloakUser.id);
        logger.info(`Successfully compensated: deleted Keycloak identity ${keycloakUser.id}`);
      } catch (compensationError: any) {
        logger.error(`CRITICAL: Failed to compensate/delete Keycloak user ${keycloakUser.id} after DB error: ${compensationError.message}`);
      }

      throw new InternalServerError('Failed to complete user registration. Transaction rolled back.');
    }
  }
}
