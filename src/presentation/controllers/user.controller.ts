import { Request, Response, NextFunction } from 'express';
import {
  ListUsersUseCase,
  GetUserByIdUseCase,
  UpdateUserProfileUseCase,
  ActivateUserUseCase,
  DeactivateUserUseCase,
  AssignRoleUseCase,
  RemoveRoleUseCase,
} from '../../application/use-cases/users/user-management.use-case';
import { RegisterUserUseCase } from '../../application/use-cases/auth/register-user.use-case';
import { ApiResponse } from '../responses/api-response';

export class UserController {
  constructor(
    private readonly listUsersUseCase: ListUsersUseCase,
    private readonly getUserByIdUseCase: GetUserByIdUseCase,
    private readonly registerUserUseCase: RegisterUserUseCase,
    private readonly updateUserProfileUseCase: UpdateUserProfileUseCase,
    private readonly activateUserUseCase: ActivateUserUseCase,
    private readonly deactivateUserUseCase: DeactivateUserUseCase,
    private readonly assignRoleUseCase: AssignRoleUseCase,
    private readonly removeRoleUseCase: RemoveRoleUseCase,
    private readonly roleProvider: any
  ) {}

  public listUsers = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
      const skip = (page - 1) * limit;

      const result = await this.listUsersUseCase.execute({
        userType: req.query.userType as any,
        status: req.query.status as any,
        search: req.query.search as string,
        skip,
        take: limit,
      });

      return ApiResponse.success(res, result.users, 200, {
        total: result.total,
        page,
        limit,
      });
    } catch (error) {
      next(error);
    }
  };

  public getUserById = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await this.getUserByIdUseCase.execute(req.params.id);
      return ApiResponse.success(res, user, 200);
    } catch (error) {
      next(error);
    }
  };

  public createUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await this.registerUserUseCase.execute({
        ...req.body,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });
      return ApiResponse.success(res, user, 201);
    } catch (error) {
      next(error);
    }
  };

  public updateUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const updated = await this.updateUserProfileUseCase.execute({
        userId: req.params.id,
        ...req.body,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });
      return ApiResponse.success(res, updated, 200);
    } catch (error) {
      next(error);
    }
  };

  public deleteUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
      await this.deactivateUserUseCase.execute(req.params.id, req.ip, req.get('user-agent'));
      return ApiResponse.success(res, { message: 'User deactivated and marked for deletion' }, 200);
    } catch (error) {
      next(error);
    }
  };

  public activateUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
      await this.activateUserUseCase.execute(req.params.id, req.ip, req.get('user-agent'));
      return ApiResponse.success(res, { message: 'User account activated successfully' }, 200);
    } catch (error) {
      next(error);
    }
  };

  public deactivateUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
      await this.deactivateUserUseCase.execute(req.params.id, req.ip, req.get('user-agent'));
      return ApiResponse.success(res, { message: 'User account deactivated successfully' }, 200);
    } catch (error) {
      next(error);
    }
  };

  public getUserRoles = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await this.getUserByIdUseCase.execute(req.params.id);
      const roles = await this.roleProvider.getUserRoles(user.keycloakUserId);
      return ApiResponse.success(res, { userId: user.id, roles }, 200);
    } catch (error) {
      next(error);
    }
  };

  public assignRole = async (req: Request, res: Response, next: NextFunction) => {
    try {
      await this.assignRoleUseCase.execute({
        userId: req.params.id,
        role: req.body.role,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });
      return ApiResponse.success(res, { message: `Role ${req.body.role} assigned successfully` }, 200);
    } catch (error) {
      next(error);
    }
  };

  public removeRole = async (req: Request, res: Response, next: NextFunction) => {
    try {
      await this.removeRoleUseCase.execute({
        userId: req.params.id,
        role: req.params.role,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });
      return ApiResponse.success(res, { message: `Role ${req.params.role} removed successfully` }, 200);
    } catch (error) {
      next(error);
    }
  };
}
