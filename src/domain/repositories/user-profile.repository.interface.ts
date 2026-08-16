import { UserProfile } from '../entities/user-profile.entity';
import { UserType, UserStatus } from '../enums';

export interface UserProfileFilter {
  userType?: UserType;
  status?: UserStatus;
  search?: string;
  skip?: number;
  take?: number;
}

export interface IUserProfileRepository {
  save(userProfile: UserProfile): Promise<UserProfile>;
  findById(id: string): Promise<UserProfile | null>;
  findByKeycloakUserId(keycloakUserId: string): Promise<UserProfile | null>;
  findByEmail(email: string): Promise<UserProfile | null>;
  findByPhone(phone: string): Promise<UserProfile | null>;
  findMany(filter?: UserProfileFilter): Promise<{ users: UserProfile[]; total: number }>;
  update(userProfile: UserProfile): Promise<UserProfile>;
  delete(id: string): Promise<void>;
  deleteByKeycloakUserId(keycloakUserId: string): Promise<void>;
}
