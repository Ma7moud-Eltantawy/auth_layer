import { UserType, UserStatus } from '../../domain/enums';

export interface RegisterUserDto {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone: string;
  userType: UserType;
  ipAddress?: string;
  userAgent?: string;
}

export interface LoginDto {
  username: string; // email or username
  password: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface RefreshTokenDto {
  refreshToken: string;
}

export interface LogoutDto {
  refreshToken: string;
  userId?: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface ForgotPasswordDto {
  email: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface ResetPasswordDto {
  userId: string;
  newPassword: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface UpdateProfileDto {
  userId: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface AssignRoleDto {
  userId: string;
  role: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface RemoveRoleDto {
  userId: string;
  role: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface UserResponseDto {
  id: string;
  keycloakUserId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  userType: UserType;
  status: UserStatus;
  roles?: string[];
  createdAt: Date;
  updatedAt: Date;
}
