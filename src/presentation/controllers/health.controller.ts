import { Request, Response } from 'express';
import { prisma } from '../../infrastructure/database/prisma.service';
import { config } from '../../infrastructure/config/env';
import { ApiResponse } from '../responses/api-response';

export class HealthController {
  public health = async (req: Request, res: Response) => {
    return ApiResponse.success(res, { status: 'UP', service: 'auth-backend-microservice' }, 200);
  };

  public live = async (req: Request, res: Response) => {
    return ApiResponse.success(res, { status: 'ALIVE' }, 200);
  };

  public ready = async (req: Request, res: Response) => {
    const checks: Record<string, string> = {
      database: 'DOWN',
      keycloak: 'UNKNOWN',
    };

    let isHealthy = true;

    // Check DB
    try {
      await prisma.$queryRaw`SELECT 1`;
      checks.database = 'UP';
    } catch (dbError) {
      isHealthy = false;
      checks.database = 'DOWN';
    }

    // Check Keycloak connectivity
    try {
      const response = await fetch(`${config.KEYCLOAK_BASE_URL.replace(/\/$/, '')}/health/live`).catch(() => null);
      checks.keycloak = response && response.ok ? 'UP' : 'DEGRADED';
    } catch (kcError) {
      checks.keycloak = 'DEGRADED';
    }

    const statusCode = isHealthy ? 200 : 503;
    return ApiResponse.success(res, { status: isHealthy ? 'READY' : 'NOT_READY', checks }, statusCode);
  };
}
