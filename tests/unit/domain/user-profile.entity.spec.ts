import { UserProfile } from '../../../src/domain/entities/user-profile.entity';
import { UserType, UserStatus } from '../../../src/domain/enums';
import { Email, PhoneNumber } from '../../../src/domain/value-objects';

describe('UserProfile Domain Entity', () => {
  it('should initialize UserProfile with default PENDING_VERIFICATION status', () => {
    const profile = new UserProfile({
      keycloakUserId: 'kc-12345',
      firstName: '  Ahmed ',
      lastName: ' Hassan ',
      email: new Email('ahmed@logistics.com'),
      phone: new PhoneNumber('+201001234567'),
      userType: UserType.DRIVER,
    });

    expect(profile.keycloakUserId).toBe('kc-12345');
    expect(profile.firstName).toBe('Ahmed');
    expect(profile.lastName).toBe('Hassan');
    expect(profile.email.getValue()).toBe('ahmed@logistics.com');
    expect(profile.userType).toBe(UserType.DRIVER);
    expect(profile.status).toBe(UserStatus.PENDING_VERIFICATION);
  });

  it('should activate user status properly', () => {
    const profile = new UserProfile({
      keycloakUserId: 'kc-12345',
      firstName: 'Ahmed',
      lastName: 'Hassan',
      email: new Email('ahmed@logistics.com'),
      phone: new PhoneNumber('+201001234567'),
      userType: UserType.DRIVER,
    });

    profile.activate();
    expect(profile.status).toBe(UserStatus.ACTIVE);
  });

  it('should deactivate user status properly', () => {
    const profile = new UserProfile({
      keycloakUserId: 'kc-12345',
      firstName: 'Ahmed',
      lastName: 'Hassan',
      email: new Email('ahmed@logistics.com'),
      phone: new PhoneNumber('+201001234567'),
      userType: UserType.DRIVER,
    });

    profile.deactivate();
    expect(profile.status).toBe(UserStatus.INACTIVE);
  });
});
