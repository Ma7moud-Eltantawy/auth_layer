import { PrismaClient } from '@prisma/client';
import { logger } from '../../shared/utils/logger';

class PrismaService {
  private static instance: PrismaClient;

  public static getInstance(): PrismaClient {
    if (!PrismaService.instance) {
      PrismaService.instance = new PrismaClient({
        log: ['error', 'warn'],
      });
      logger.info('Prisma Client initialized');
    }
    return PrismaService.instance;
  }
}

export const prisma = PrismaService.getInstance();
