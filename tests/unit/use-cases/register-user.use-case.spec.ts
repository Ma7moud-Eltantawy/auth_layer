import { RegisterUserUseCase } from '../../../src/application/use-cases/auth/register-user.use-case';
import { UserType, UserStatus } from '../../../src/domain/enums';
import { InternalServerError } from '../../../src/shared/errors/app.error';

describe('RegisterUserUseCase Unit Tests', () => {
  let userProfileRepositoryMock: any;
  let auditLogRepositoryMock: any;
  let userIdentityRepositoryMock: any;
  let roleProviderMock: any;
  let useCase: RegisterUserUseCase;

  beforeEach(() => {
    userProfileRepositoryMock = {
      findByEmail: jest.fn().mockResolvedValue(null),
      findByPhone: jest.fn().mockResolvedValue(null),
      save: jest.fn(),
    };

    auditLogRepositoryMock = {
      save: jest.fn().mockResolvedValue({ id: 'audit-1' }),
    };

    userIdentityRepositoryMock = {
      createIdentity: jest.fn().mockResolvedValue({ id: 'kc-uuid-999' }),
      deleteIdentity: jest.fn().mockResolvedValue(undefined),
    };

    roleProviderMock = {
      assignRoleToUser: jest.fn().mockResolvedValue(undefined),
    };

    useCase = new RegisterUserUseCase(
      userProfileRepositoryMock,
      auditLogRepositoryMock,
      userIdentityRepositoryMock,
      roleProviderMock
    );
  });

  it('should register a new user successfully', async () => {
    userProfileRepositoryMock.save.mockImplementation(async (profile: any) => ({
      id: 'db-profile-uuid',
      keycloakUserId: profile.keycloakUserId,
      firstName: profile.firstName,
      lastName: profile.lastName,
      email: profile.email,
      phone: profile.phone,
      userType: profile.userType,
      status: profile.status,
      createdAt: new Date(),
      updatedAt: new Date(),
    }));

    const result = await useCase.execute({
      email: 'driver@logistics.com',
      password: 'Password123!',
      firstName: 'Driver',
      lastName: 'One',
      phone: '+201009998877',
      userType: UserType.DRIVER,
    });

    expect(userIdentityRepositoryMock.createIdentity).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'driver@logistics.com' })
    );
    expect(roleProviderMock.assignRoleToUser).toHaveBeenCalledWith('kc-uuid-999', UserType.DRIVER);
    expect(userProfileRepositoryMock.save).toHaveBeenCalled();
    expect(auditLogRepositoryMock.save).toHaveBeenCalled();

    expect(result.id).toBe('db-profile-uuid');
    expect(result.keycloakUserId).toBe('kc-uuid-999');
    expect(result.userType).toBe(UserType.DRIVER);
  });

  it('should trigger compensation (delete Keycloak identity) if saving to PostgreSQL fails', async () => {
    userProfileRepositoryMock.save.mockRejectedValue(new Error('DB Connection Timeout'));

    await expect(
      useCase.execute({
        email: 'merchant@logistics.com',
        password: 'Password123!',
        firstName: 'Merchant',
        lastName: 'One',
        phone: '+201009998878',
        userType: UserType.MERCHANT,
      })
    ).rejects.toThrow(InternalServerError);

    // Verify compensation occurred!
    expect(userIdentityRepositoryMock.deleteIdentity).toHaveBeenCalledWith('kc-uuid-999');
  });
});
