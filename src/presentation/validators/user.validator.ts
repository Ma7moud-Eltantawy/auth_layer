import { z } from 'zod';
import { UserType, UserStatus } from '../../domain/enums';

export const ListUsersQuerySchema = z.object({
  userType: z.nativeEnum(UserType).optional(),
  status: z.nativeEnum(UserStatus).optional(),
  search: z.string().optional(),
  page: z.string().transform((val) => parseInt(val, 10)).optional(),
  limit: z.string().transform((val) => parseInt(val, 10)).optional(),
});

export const UpdateUserSchema = z.object({
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  phone: z.string().min(5).optional(),
});

export const AssignRoleSchema = z.object({
  role: z.string().min(1, 'Role name is required'),
});

export const CreateUserByAdminSchema = z.object({
  email: z.string().email('Invalid email address format'),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  phone: z.string().min(5, 'Phone number is required'),
  userType: z.nativeEnum(UserType),
});
