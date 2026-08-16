export interface JwtPayload {
  sub: string; // keycloakUserId
  email?: string;
  preferred_username?: string;
  given_name?: string;
  family_name?: string;
  realm_access?: {
    roles: string[];
  };
  resource_access?: Record<string, { roles: string[] }>;
  iss?: string;
  aud?: string | string[];
  exp?: number;
  iat?: number;
}

export interface IJwtService {
  verifyToken(token: string): Promise<JwtPayload>;
  extractKeycloakUserId(token: string): string;
  extractRoles(payload: JwtPayload): string[];
}
