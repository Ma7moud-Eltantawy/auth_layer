import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().transform((val) => parseInt(val, 10)).default('3000'),
  DATABASE_URL: z.string().url({ message: 'DATABASE_URL must be a valid connection string' }),
  KEYCLOAK_BASE_URL: z.string().url({ message: 'KEYCLOAK_BASE_URL must be a valid URL' }),
  KEYCLOAK_REALM: z.string().min(1, { message: 'KEYCLOAK_REALM is required' }),
  KEYCLOAK_CLIENT_ID: z.string().min(1, { message: 'KEYCLOAK_CLIENT_ID is required' }),
  KEYCLOAK_CLIENT_SECRET: z.string().min(1, { message: 'KEYCLOAK_CLIENT_SECRET is required' }),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  JWT_ISSUER: z.string().url().optional(),
  JWT_AUDIENCE: z.string().default('account'),
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'http', 'debug']).default('info'),
});

const parseEnv = () => {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    console.error('❌ Invalid environment variables configuration:');
    console.error(JSON.stringify(result.error.format(), null, 2));
    throw new Error('Invalid environment configuration');
  }
  return result.data;
};

export const config = parseEnv();
export type Config = typeof config;
