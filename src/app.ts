import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import openApiDocument from './swagger/openapi.json';

// Infrastructure Services & Adapters
import { prisma } from './infrastructure/database/prisma.service';
import { RedisService } from './infrastructure/redis/redis.service';
import { KeycloakClient } from './infrastructure/keycloak/keycloak.client';
import { KeycloakAuthAdapter } from './infrastructure/keycloak/keycloak-auth.adapter';
import { KeycloakUserAdapter } from './infrastructure/keycloak/keycloak-user.adapter';
import { KeycloakRoleAdapter } from './infrastructure/keycloak/keycloak-role.adapter';
import { JwtService } from './infrastructure/jwt/jwt.service';
import { PrismaUserProfileRepository } from './infrastructure/repositories/prisma-user-profile.repository';
import { PrismaAuditLogRepository } from './infrastructure/repositories/prisma-audit-log.repository';

// Use Cases
import { RegisterUserUseCase } from './application/use-cases/auth/register-user.use-case';
import { LoginUserUseCase } from './application/use-cases/auth/login-user.use-case';
import { RefreshTokenUseCase } from './application/use-cases/auth/refresh-token.use-case';
import { LogoutUserUseCase } from './application/use-cases/auth/logout-user.use-case';
import { ForgotPasswordUseCase, ResetPasswordUseCase } from './application/use-cases/auth/password-management.use-case';
import { VerifyEmailUseCase, ResendVerificationUseCase, GetUserProfileUseCase } from './application/use-cases/auth/verification-profile.use-case';
import {
  ListUsersUseCase,
  GetUserByIdUseCase,
  UpdateUserProfileUseCase,
  ActivateUserUseCase,
  DeactivateUserUseCase,
  AssignRoleUseCase,
  RemoveRoleUseCase,
} from './application/use-cases/users/user-management.use-case';

// Presentation Layer
import { AuthController } from './presentation/controllers/auth.controller';
import { UserController } from './presentation/controllers/user.controller';
import { HealthController } from './presentation/controllers/health.controller';
import { createAuthRouter } from './presentation/routes/auth.routes';
import { createUserRouter } from './presentation/routes/user.routes';
import { createHealthRouter } from './presentation/routes/health.routes';
import { requestIdMiddleware } from './presentation/middleware/request-id.middleware';
import { errorHandler } from './presentation/middleware/error-handler.middleware';
import { apiRateLimiter } from './presentation/middleware/rate-limiter.middleware';

export const createApp = (): Application => {
  const app = express();

  // Standard Security & Body Parsing Middlewares
  app.use(helmet());
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(requestIdMiddleware);
  app.use(apiRateLimiter);

  // 1. Dependency Injection Wiring (Composition Root)
  const redisService = new RedisService();
  const keycloakClient = new KeycloakClient();
  const keycloakAuthAdapter = new KeycloakAuthAdapter(keycloakClient);
  const keycloakUserAdapter = new KeycloakUserAdapter(keycloakClient);
  const keycloakRoleAdapter = new KeycloakRoleAdapter(keycloakClient);
  const jwtService = new JwtService();

  const userProfileRepository = new PrismaUserProfileRepository(prisma);
  const auditLogRepository = new PrismaAuditLogRepository(prisma);

  // 2. Auth Use Cases
  const registerUserUseCase = new RegisterUserUseCase(
    userProfileRepository,
    auditLogRepository,
    keycloakUserAdapter,
    keycloakRoleAdapter
  );
  const loginUserUseCase = new LoginUserUseCase(
    keycloakAuthAdapter,
    userProfileRepository,
    auditLogRepository
  );
  const refreshTokenUseCase = new RefreshTokenUseCase(keycloakAuthAdapter);
  const logoutUserUseCase = new LogoutUserUseCase(keycloakAuthAdapter, auditLogRepository);
  const forgotPasswordUseCase = new ForgotPasswordUseCase(
    keycloakAuthAdapter,
    userProfileRepository,
    auditLogRepository
  );
  const resetPasswordUseCase = new ResetPasswordUseCase(
    keycloakAuthAdapter,
    userProfileRepository,
    auditLogRepository
  );
  const verifyEmailUseCase = new VerifyEmailUseCase(
    keycloakAuthAdapter,
    userProfileRepository,
    auditLogRepository
  );
  const resendVerificationUseCase = new ResendVerificationUseCase(
    keycloakAuthAdapter,
    userProfileRepository
  );
  const getUserProfileUseCase = new GetUserProfileUseCase(
    userProfileRepository,
    keycloakRoleAdapter
  );

  // 3. User Management Use Cases
  const listUsersUseCase = new ListUsersUseCase(userProfileRepository);
  const getUserByIdUseCase = new GetUserByIdUseCase(userProfileRepository, keycloakRoleAdapter);
  const updateUserProfileUseCase = new UpdateUserProfileUseCase(
    userProfileRepository,
    keycloakUserAdapter,
    auditLogRepository
  );
  const activateUserUseCase = new ActivateUserUseCase(
    userProfileRepository,
    keycloakUserAdapter,
    auditLogRepository
  );
  const deactivateUserUseCase = new DeactivateUserUseCase(
    userProfileRepository,
    keycloakUserAdapter,
    auditLogRepository
  );
  const assignRoleUseCase = new AssignRoleUseCase(
    userProfileRepository,
    keycloakRoleAdapter,
    auditLogRepository
  );
  const removeRoleUseCase = new RemoveRoleUseCase(
    userProfileRepository,
    keycloakRoleAdapter,
    auditLogRepository
  );

  // 4. Controllers
  const authController = new AuthController(
    registerUserUseCase,
    loginUserUseCase,
    refreshTokenUseCase,
    logoutUserUseCase,
    forgotPasswordUseCase,
    resetPasswordUseCase,
    verifyEmailUseCase,
    resendVerificationUseCase,
    getUserProfileUseCase
  );

  const userController = new UserController(
    listUsersUseCase,
    getUserByIdUseCase,
    registerUserUseCase,
    updateUserProfileUseCase,
    activateUserUseCase,
    deactivateUserUseCase,
    assignRoleUseCase,
    removeRoleUseCase,
    keycloakRoleAdapter
  );

  const healthController = new HealthController();

  // 5. OpenAPI Swagger Documentation Route
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));

  // 6. Routes Setup
  app.use('/health', createHealthRouter(healthController));
  app.use('/api/v1/auth', createAuthRouter(authController, jwtService, keycloakRoleAdapter));
  app.use('/api/v1/users', createUserRouter(userController, jwtService, keycloakRoleAdapter));

  // 7. Centralized Error Handler
  app.use(errorHandler);

  return app;
};
