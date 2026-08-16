import { Request, Response, NextFunction } from 'express';
import { RegisterUserUseCase } from '../../application/use-cases/auth/register-user.use-case';
import { LoginUserUseCase } from '../../application/use-cases/auth/login-user.use-case';
import { RefreshTokenUseCase } from '../../application/use-cases/auth/refresh-token.use-case';
import { LogoutUserUseCase } from '../../application/use-cases/auth/logout-user.use-case';
import { ForgotPasswordUseCase, ResetPasswordUseCase } from '../../application/use-cases/auth/password-management.use-case';
import { VerifyEmailUseCase, ResendVerificationUseCase, GetUserProfileUseCase } from '../../application/use-cases/auth/verification-profile.use-case';
import { ApiResponse } from '../responses/api-response';

export class AuthController {
  constructor(
    private readonly registerUserUseCase: RegisterUserUseCase,
    private readonly loginUserUseCase: LoginUserUseCase,
    private readonly refreshTokenUseCase: RefreshTokenUseCase,
    private readonly logoutUserUseCase: LogoutUserUseCase,
    private readonly forgotPasswordUseCase: ForgotPasswordUseCase,
    private readonly resetPasswordUseCase: ResetPasswordUseCase,
    private readonly verifyEmailUseCase: VerifyEmailUseCase,
    private readonly resendVerificationUseCase: ResendVerificationUseCase,
    private readonly getUserProfileUseCase: GetUserProfileUseCase
  ) {}

  public register = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userProfile = await this.registerUserUseCase.execute({
        ...req.body,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });
      return ApiResponse.success(res, userProfile, 201);
    } catch (error) {
      next(error);
    }
  };

  public login = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await this.loginUserUseCase.execute({
        ...req.body,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });
      return ApiResponse.success(res, result, 200);
    } catch (error) {
      next(error);
    }
  };

  public refresh = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const tokens = await this.refreshTokenUseCase.execute(req.body);
      return ApiResponse.success(res, tokens, 200);
    } catch (error) {
      next(error);
    }
  };

  public logout = async (req: Request, res: Response, next: NextFunction) => {
    try {
      await this.logoutUserUseCase.execute({
        refreshToken: req.body.refreshToken,
        userId: req.user?.keycloakUserId,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });
      return ApiResponse.success(res, { message: 'Logged out successfully' }, 200);
    } catch (error) {
      next(error);
    }
  };

  public forgotPassword = async (req: Request, res: Response, next: NextFunction) => {
    try {
      await this.forgotPasswordUseCase.execute({
        email: req.body.email,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });
      return ApiResponse.success(res, { message: 'If the email exists, a reset link has been sent' }, 200);
    } catch (error) {
      next(error);
    }
  };

  public resetPassword = async (req: Request, res: Response, next: NextFunction) => {
    try {
      await this.resetPasswordUseCase.execute({
        userId: req.body.userId || req.user?.keycloakUserId,
        newPassword: req.body.newPassword,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });
      return ApiResponse.success(res, { message: 'Password reset successfully' }, 200);
    } catch (error) {
      next(error);
    }
  };

  public verifyEmail = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const keycloakUserId = req.body.keycloakUserId || req.user?.keycloakUserId;
      await this.verifyEmailUseCase.execute(keycloakUserId, req.ip, req.get('user-agent'));
      return ApiResponse.success(res, { message: 'Email verified successfully' }, 200);
    } catch (error) {
      next(error);
    }
  };

  public resendVerification = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const keycloakUserId = req.user?.keycloakUserId;
      if (!keycloakUserId) {
        return ApiResponse.error(res, 'UNAUTHORIZED', 'Authentication required', 401);
      }
      await this.resendVerificationUseCase.execute(keycloakUserId);
      return ApiResponse.success(res, { message: 'Verification email sent' }, 200);
    } catch (error) {
      next(error);
    }
  };

  public me = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const profile = await this.getUserProfileUseCase.execute(req.user!.keycloakUserId);
      return ApiResponse.success(res, profile, 200);
    } catch (error) {
      next(error);
    }
  };
}
