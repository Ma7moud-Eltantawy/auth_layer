import { RegisterUserSchema } from '../../../src/presentation/validators/auth.validator';
import { UserType } from '../../../src/domain/enums';

describe('Auth Zod Validator Schemas', () => {
  it('should validate valid user registration payload', () => {
    const validPayload = {
      email: 'customer@logistics.com',
      password: 'Password123!',
      firstName: 'Customer',
      lastName: 'One',
      phone: '+201005554433',
      userType: UserType.CUSTOMER,
    };

    const result = RegisterUserSchema.safeParse(validPayload);
    expect(result.success).toBe(true);
  });

  it('should reject registration payload with weak password', () => {
    const invalidPayload = {
      email: 'customer@logistics.com',
      password: 'weak',
      firstName: 'Customer',
      lastName: 'One',
      phone: '+201005554433',
      userType: UserType.CUSTOMER,
    };

    const result = RegisterUserSchema.safeParse(invalidPayload);
    expect(result.success).toBe(false);
  });
});
