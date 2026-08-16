import Redis from 'ioredis';
import { ICacheService } from '../../application/interfaces/cache-service.interface';
import { config } from '../config/env';
import { logger } from '../../shared/utils/logger';

export class RedisService implements ICacheService {
  private client: Redis | null = null;
  private isConnected = false;

  constructor() {
    try {
      this.client = new Redis(config.REDIS_URL, {
        maxRetriesPerRequest: 3,
        enableOfflineQueue: false,
        lazyConnect: true,
      });

      this.client.on('connect', () => {
        this.isConnected = true;
        logger.info('Connected to Redis server');
      });

      this.client.on('error', (err) => {
        this.isConnected = false;
        logger.warn(`Redis connection warning: ${err.message}`);
      });

      this.client.connect().catch((err) => {
        logger.warn(`Initial Redis connection failed: ${err.message}. Cache service running in memory fallback mode.`);
      });
    } catch (error: any) {
      logger.warn(`Redis initialization skipped/failed: ${error.message}`);
    }
  }

  public async get<T>(key: string): Promise<T | null> {
    if (!this.client || !this.isConnected) return null;
    try {
      const data = await this.client.get(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      return null;
    }
  }

  public async set(key: string, value: any, ttlSeconds?: number): Promise<void> {
    if (!this.client || !this.isConnected) return;
    try {
      const stringified = JSON.stringify(value);
      if (ttlSeconds) {
        await this.client.setex(key, ttlSeconds, stringified);
      } else {
        await this.client.set(key, stringified);
      }
    } catch (error: any) {
      logger.warn(`Failed to set cache key ${key}: ${error.message}`);
    }
  }

  public async del(key: string): Promise<void> {
    if (!this.client || !this.isConnected) return;
    try {
      await this.client.del(key);
    } catch (error: any) {
      logger.warn(`Failed to delete cache key ${key}: ${error.message}`);
    }
  }

  public async increment(key: string, ttlSeconds?: number): Promise<number> {
    if (!this.client || !this.isConnected) return 1;
    try {
      const count = await this.client.incr(key);
      if (count === 1 && ttlSeconds) {
        await this.client.expire(key, ttlSeconds);
      }
      return count;
    } catch (error) {
      return 1;
    }
  }
}
