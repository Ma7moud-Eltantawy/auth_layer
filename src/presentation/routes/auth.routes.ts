import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { validateRequest } from '../middleware/validation.middleware';
import { authenticate } from '../middleware/authenticate.middleware';
import { authRateLimiter } from '../middleware/rate-limiter.middleware';
import {
  RegisterUserSchema,
  LoginSchema,
  RefreshTokenSchema,
  ForgotPasswordSchema,
  ResetPasswordSchema,
} from '../validators/auth.validator';
import { IJwtService } from '../../application/interfaces/jwt-service.interface';
import { IRoleProvider } from '../../application/interfaces/identity-provider.interface';

export const createAuthRouter = (
  authController: AuthController,
  jwtService: IJwtService,
  roleProvider: IRoleProvider
): Router => {
  const router = Router();
  const authMiddleware = authenticate(jwtService, roleProvider);

  router.post('/register', authRateLimiter, validateRequest(RegisterUserSchema), authController.register);
  router.post('/login', authRateLimiter, validateRequest(LoginSchema), authController.login);
  router.post('/refresh', validateRequest(RefreshTokenSchema), authController.refresh);
  router.post('/logout', validateRequest(RefreshTokenSchema), authController.logout);

  router.post('/forgot-password', authRateLimiter, validateRequest(ForgotPasswordSchema), authController.forgotPassword);
  router.post('/reset-password', validateRequest(ResetPasswordSchema), authController.resetPassword);

  router.post('/verify-email', authMiddleware, authController.verifyEmail);
  router.post('/resend-verification', authMiddleware, authController.resendVerification);

  router.get('/me', authMiddleware, authController.me);

  return router;
};
