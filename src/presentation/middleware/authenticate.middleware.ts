import { Request, Response, NextFunction } from 'express';
import { IJwtService } from '../../application/interfaces/jwt-service.interface';
import { IRoleProvider } from '../../application/interfaces/identity-provider.interface';
import { ApiResponse } from '../responses/api-response';
import { logger } from '../../shared/utils/logger';

export interface AuthenticatedUser {
  keycloakUserId: string;
  email?: string;
  roles: string[];
  permissions: string[];
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export const authenticate = (jwtService: IJwtService, roleProvider: IRoleProvider) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return ApiResponse.error(res, 'UNAUTHORIZED', 'Missing or invalid Authorization header', 401);
      }

      const token = authHeader.split(' ')[1];
      const payload = await jwtService.verifyToken(token);
      const keycloakUserId = jwtService.extractKeycloakUserId(token);
      const roles = jwtService.extractRoles(payload);

      // Aggregate permissions for extracted roles
      const permissionsSet = new Set<string>();
      for (const role of roles) {
        const perms = await roleProvider.getRolePermissions(role);
        perms.forEach((p) => permissionsSet.add(p));
      }

      req.user = {
        keycloakUserId,
        email: payload.email,
        roles,
        permissions: Array.from(permissionsSet),
      };

      next();
    } catch (error: any) {
      logger.warn(`Authentication middleware rejected request: ${error.message}`);
      return ApiResponse.error(
        res,
        error.code || 'UNAUTHORIZED',
        error.message || 'Authentication failed',
        error.statusCode || 401
      );
    }
  };
};
