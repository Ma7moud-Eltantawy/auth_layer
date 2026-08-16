export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  refreshExpiresIn: number;
  tokenType: string;
}

export interface KeycloakUserIdentity {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  enabled: boolean;
  emailVerified: boolean;
  attributes?: Record<string, string[]>;
}

export interface CreateIdentityParams {
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  password?: string;
  enabled?: boolean;
  emailVerified?: boolean;
  attributes?: Record<string, string[]>;
}

export interface IIdentityProvider {
  login(username: string, password: string): Promise<TokenResponse>;
  refreshToken(refreshToken: string): Promise<TokenResponse>;
  logout(refreshToken: string): Promise<void>;
  sendPasswordResetEmail(keycloakUserId: string): Promise<void>;
  resetPassword(keycloakUserId: string, newPassword: string): Promise<void>;
  verifyEmail(keycloakUserId: string): Promise<void>;
  sendVerificationEmail(keycloakUserId: string): Promise<void>;
}

export interface IUserIdentityRepository {
  createIdentity(params: CreateIdentityParams): Promise<KeycloakUserIdentity>;
  getIdentityById(id: string): Promise<KeycloakUserIdentity | null>;
  getIdentityByEmail(email: string): Promise<KeycloakUserIdentity | null>;
  updateIdentity(id: string, params: Partial<CreateIdentityParams>): Promise<void>;
  deleteIdentity(id: string): Promise<void>;
  setUserEnabled(id: string, enabled: boolean): Promise<void>;
}

export interface IRoleProvider {
  assignRoleToUser(keycloakUserId: string, roleName: string): Promise<void>;
  removeRoleFromUser(keycloakUserId: string, roleName: string): Promise<void>;
  getUserRoles(keycloakUserId: string): Promise<string[]>;
  getRolePermissions(roleName: string): Promise<string[]>;
}
