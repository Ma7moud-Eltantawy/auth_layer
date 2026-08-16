import { LoginUserUseCase } from '../../../src/application/use-cases/auth/login-user.use-case';
import { UserStatus } from '../../../src/domain/enums';
import { InvalidCredentialsError, UserInactiveError } from '../../../src/shared/errors/app.error';

describe('LoginUserUseCase Unit Tests', () => {
  let identityProviderMock: any;
  let userProfileRepositoryMock: any;
  let auditLogRepositoryMock: any;
  let useCase: LoginUserUseCase;

  beforeEach(() => {
    identityProviderMock = {
      login: jest.fn(),
    };

    userProfileRepositoryMock = {
      findByEmail: jest.fn(),
    };

    auditLogRepositoryMock = {
      save: jest.fn().mockResolvedValue({ id: 'audit-1' }),
    };

    useCase = new LoginUserUseCase(
      identityProviderMock,
      userProfileRepositoryMock,
      auditLogRepositoryMock
    );
  });

  it('should authenticate user and return tokens when credentials and account status are valid', async () => {
    identityProviderMock.login.mockResolvedValue({
      accessToken: 'access-token-123',
      refreshToken: 'refresh-token-123',
      expiresIn: 300,
      refreshExpiresIn: 1800,
      tokenType: 'Bearer',
    });

    userProfileRepositoryMock.findByEmail.mockResolvedValue({
      id: 'profile-1',
      keycloakUserId: 'kc-1',
      email: { getValue: () => 'user@logistics.com' },
      firstName: 'User',
      lastName: 'One',
      userType: 'CUSTOMER',
      status: UserStatus.ACTIVE,
    });

    const result = await useCase.execute({
      username: 'user@logistics.com',
      password: 'Password123!',
    });

    expect(result.tokens.accessToken).toBe('access-token-123');
    expect(result.userProfile.id).toBe('profile-1');
    expect(auditLogRepositoryMock.save).toHaveBeenCalled();
  });

  it('should throw UserInactiveError if account is suspended', async () => {
    identityProviderMock.login.mockResolvedValue({
      accessToken: 'access-token-123',
      refreshToken: 'refresh-token-123',
      expiresIn: 300,
      refreshExpiresIn: 1800,
      tokenType: 'Bearer',
    });

    userProfileRepositoryMock.findByEmail.mockResolvedValue({
      id: 'profile-1',
      keycloakUserId: 'kc-1',
      email: { getValue: () => 'user@logistics.com' },
      status: UserStatus.SUSPENDED,
    });

    await expect(
      useCase.execute({
        username: 'user@logistics.com',
        password: 'Password123!',
      })
    ).rejects.toThrow(UserInactiveError);
  });
});
