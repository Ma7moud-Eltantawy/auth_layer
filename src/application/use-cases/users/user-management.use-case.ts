import { IUserProfileRepository, UserProfileFilter } from '../../../domain/repositories/user-profile.repository.interface';
import { IAuditLogRepository } from '../../../domain/repositories/audit-log.repository.interface';
import { IUserIdentityRepository, IRoleProvider } from '../../interfaces/identity-provider.interface';
import { AuditLog } from '../../../domain/entities/audit-log.entity';
import { AuditAction } from '../../../domain/enums';
import { UserNotFoundError } from '../../../shared/errors/app.error';
import { UserResponseDto, UpdateProfileDto, AssignRoleDto, RemoveRoleDto } from '../../dto';
import { PhoneNumber } from '../../../domain/value-objects';

export class ListUsersUseCase {
  constructor(private readonly userProfileRepository: IUserProfileRepository) {}

  public async execute(filter: UserProfileFilter): Promise<{ users: UserResponseDto[]; total: number }> {
    const { users, total } = await this.userProfileRepository.findMany(filter);
    return {
      users: users.map((u) => ({
        id: u.id!,
        keycloakUserId: u.keycloakUserId,
        firstName: u.firstName,
        lastName: u.lastName,
        email: u.email.getValue(),
        phone: u.phone.getValue(),
        userType: u.userType,
        status: u.status,
        createdAt: u.createdAt,
        updatedAt: u.updatedAt,
      })),
      total,
    };
  }
}

export class GetUserByIdUseCase {
  constructor(
    private readonly userProfileRepository: IUserProfileRepository,
    private readonly roleProvider: IRoleProvider
  ) {}

  public async execute(id: string): Promise<UserResponseDto> {
    let profile = await this.userProfileRepository.findById(id);
    if (!profile) {
      profile = await this.userProfileRepository.findByKeycloakUserId(id);
    }
    if (!profile) {
      throw new UserNotFoundError(`User with ID ${id} not found`);
    }

    const roles = await this.roleProvider.getUserRoles(profile.keycloakUserId);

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

export class UpdateUserProfileUseCase {
  constructor(
    private readonly userProfileRepository: IUserProfileRepository,
    private readonly userIdentityRepository: IUserIdentityRepository,
    private readonly auditLogRepository: IAuditLogRepository
  ) {}

  public async execute(dto: UpdateProfileDto): Promise<UserResponseDto> {
    const profile = await this.userProfileRepository.findById(dto.userId);
    if (!profile) {
      throw new UserNotFoundError(`User profile with ID ${dto.userId} not found`);
    }

    const phone = dto.phone ? new PhoneNumber(dto.phone) : undefined;
    profile.updateProfile(dto.firstName, dto.lastName, phone);
    const updated = await this.userProfileRepository.update(profile);

    // Sync Keycloak
    await this.userIdentityRepository.updateIdentity(profile.keycloakUserId, {
      firstName: dto.firstName,
      lastName: dto.lastName,
    });

    await this.auditLogRepository.save(
      new AuditLog({
        userId: updated.id,
        action: AuditAction.USER_UPDATED,
        resource: 'UserProfile',
        resourceId: updated.id,
        ipAddress: dto.ipAddress,
        userAgent: dto.userAgent,
      })
    );

    return {
      id: updated.id!,
      keycloakUserId: updated.keycloakUserId,
      firstName: updated.firstName,
      lastName: updated.lastName,
      email: updated.email.getValue(),
      phone: updated.phone.getValue(),
      userType: updated.userType,
      status: updated.status,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
    };
  }
}

export class ActivateUserUseCase {
  constructor(
    private readonly userProfileRepository: IUserProfileRepository,
    private readonly userIdentityRepository: IUserIdentityRepository,
    private readonly auditLogRepository: IAuditLogRepository
  ) {}

  public async execute(userId: string, ipAddress?: string, userAgent?: string): Promise<void> {
    const profile = await this.userProfileRepository.findById(userId);
    if (!profile) {
      throw new UserNotFoundError('User profile not found');
    }

    profile.activate();
    await this.userProfileRepository.update(profile);
    await this.userIdentityRepository.setUserEnabled(profile.keycloakUserId, true);

    await this.auditLogRepository.save(
      new AuditLog({
        userId: profile.id,
        action: AuditAction.USER_ACTIVATED,
        resource: 'UserProfile',
        resourceId: profile.id,
        ipAddress,
        userAgent,
      })
    );
  }
}

export class DeactivateUserUseCase {
  constructor(
    private readonly userProfileRepository: IUserProfileRepository,
    private readonly userIdentityRepository: IUserIdentityRepository,
    private readonly auditLogRepository: IAuditLogRepository
  ) {}

  public async execute(userId: string, ipAddress?: string, userAgent?: string): Promise<void> {
    const profile = await this.userProfileRepository.findById(userId);
    if (!profile) {
      throw new UserNotFoundError('User profile not found');
    }

    profile.deactivate();
    await this.userProfileRepository.update(profile);
    await this.userIdentityRepository.setUserEnabled(profile.keycloakUserId, false);

    await this.auditLogRepository.save(
      new AuditLog({
        userId: profile.id,
        action: AuditAction.USER_DEACTIVATED,
        resource: 'UserProfile',
        resourceId: profile.id,
        ipAddress,
        userAgent,
      })
    );
  }
}

export class AssignRoleUseCase {
  constructor(
    private readonly userProfileRepository: IUserProfileRepository,
    private readonly roleProvider: IRoleProvider,
    private readonly auditLogRepository: IAuditLogRepository
  ) {}

  public async execute(dto: AssignRoleDto): Promise<void> {
    const profile = await this.userProfileRepository.findById(dto.userId);
    if (!profile) {
      throw new UserNotFoundError('User profile not found');
    }

    await this.roleProvider.assignRoleToUser(profile.keycloakUserId, dto.role);

    await this.auditLogRepository.save(
      new AuditLog({
        userId: profile.id,
        action: AuditAction.ROLE_ASSIGNED,
        resource: 'Role',
        resourceId: profile.id,
        ipAddress: dto.ipAddress,
        userAgent: dto.userAgent,
        metadata: { role: dto.role },
      })
    );
  }
}

export class RemoveRoleUseCase {
  constructor(
    private readonly userProfileRepository: IUserProfileRepository,
    private readonly roleProvider: IRoleProvider,
    private readonly auditLogRepository: IAuditLogRepository
  ) {}

  public async execute(dto: RemoveRoleDto): Promise<void> {
    const profile = await this.userProfileRepository.findById(dto.userId);
    if (!profile) {
      throw new UserNotFoundError('User profile not found');
    }

    await this.roleProvider.removeRoleFromUser(profile.keycloakUserId, dto.role);

    await this.auditLogRepository.save(
      new AuditLog({
        userId: profile.id,
        action: AuditAction.ROLE_REMOVED,
        resource: 'Role',
        resourceId: profile.id,
        ipAddress: dto.ipAddress,
        userAgent: dto.userAgent,
        metadata: { role: dto.role },
      })
    );
  }
}
