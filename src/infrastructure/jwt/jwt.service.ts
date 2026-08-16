import jwt from 'jsonwebtoken';
import jwksClient from 'jwks-rsa';
import { IJwtService, JwtPayload } from '../../application/interfaces/jwt-service.interface';
import { config } from '../config/env';
import { InvalidTokenError, UnauthorizedError } from '../../shared/errors/app.error';
import { logger } from '../../shared/utils/logger';

export class JwtService implements IJwtService {
  private jwks: jwksClient.JwksClient;

  constructor() {
    const jwksUri = `${config.KEYCLOAK_BASE_URL.replace(/\/$/, '')}/realms/${config.KEYCLOAK_REALM}/protocol/openid-connect/certs`;
    this.jwks = jwksClient({
      jwksUri,
      cache: true,
      rateLimit: true,
      jwksRequestsPerMinute: 10,
    });
  }

  public async verifyToken(token: string): Promise<JwtPayload> {
    if (!token) {
      throw new UnauthorizedError('No authentication token provided');
    }

    try {
      const decodedHeader: any = jwt.decode(token, { complete: true });
      if (!decodedHeader || !decodedHeader.header || !decodedHeader.header.kid) {
        throw new InvalidTokenError('Malformed JWT token structure');
      }

      const key = await this.jwks.getSigningKey(decodedHeader.header.kid);
      const publicKey = key.getPublicKey();

      const verifyOptions: jwt.VerifyOptions = {
        algorithms: ['RS256'],
      };

      if (config.JWT_ISSUER) {
        verifyOptions.issuer = config.JWT_ISSUER;
      }

      const payload = jwt.verify(token, publicKey, verifyOptions) as JwtPayload;
      return payload;
    } catch (error: any) {
      if (error instanceof InvalidTokenError || error instanceof UnauthorizedError) {
        throw error;
      }
      logger.warn(`JWT verification error: ${error.message}`);
      throw new InvalidTokenError(`Invalid access token: ${error.message}`);
    }
  }

  public extractKeycloakUserId(token: string): string {
    const decoded: any = jwt.decode(token);
    if (!decoded || !decoded.sub) {
      throw new InvalidTokenError('Unable to extract user identity from token');
    }
    return decoded.sub;
  }

  public extractRoles(payload: JwtPayload): string[] {
    const realmRoles = payload.realm_access?.roles || [];
    const resourceRoles = payload.resource_access?.[config.KEYCLOAK_CLIENT_ID]?.roles || [];
    return Array.from(new Set([...realmRoles, ...resourceRoles]));
  }
}
