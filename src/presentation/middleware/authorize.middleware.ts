import { Request, Response, NextFunction } from 'express';
import { ApiResponse } from '../responses/api-response';

export interface AuthorizeOptions {
  roles?: string[];
  permissions?: string[];
}

export const authorize = (options: AuthorizeOptions) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return ApiResponse.error(res, 'UNAUTHORIZED', 'User authentication context missing', 401);
    }

    const { roles, permissions } = options;

    // Check Role match (at least one role matches)
    if (roles && roles.length > 0) {
      const hasRole = roles.some((requiredRole) => req.user!.roles.includes(requiredRole));
      if (!hasRole) {
        return ApiResponse.error(
          res,
          'FORBIDDEN',
          `Insufficient role permissions. Required one of: ${roles.join(', ')}`,
          403
        );
      }
    }

    // Check Permission match (at least one permission matches)
    if (permissions && permissions.length > 0) {
      const hasPermission = permissions.some((requiredPerm) => req.user!.permissions.includes(requiredPerm));
      if (!hasPermission) {
        return ApiResponse.error(
          res,
          'FORBIDDEN',
          `Access denied. Required permission: ${permissions.join(', ')}`,
          403
        );
      }
    }

    next();
  };
};

export const requireRole = (...roles: string[]) => authorize({ roles });
export const requirePermission = (...permissions: string[]) => authorize({ permissions });
