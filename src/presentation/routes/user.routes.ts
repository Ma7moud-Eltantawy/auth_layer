import { Router } from 'express';
import { UserController } from '../controllers/user.controller';
import { validateRequest } from '../middleware/validation.middleware';
import { authenticate } from '../middleware/authenticate.middleware';
import { requirePermission, requireRole } from '../middleware/authorize.middleware';
import {
  ListUsersQuerySchema,
  UpdateUserSchema,
  AssignRoleSchema,
  CreateUserByAdminSchema,
} from '../validators/user.validator';
import { Permission, Role } from '../../domain/enums';
import { IJwtService } from '../../application/interfaces/jwt-service.interface';
import { IRoleProvider } from '../../application/interfaces/identity-provider.interface';

export const createUserRouter = (
  userController: UserController,
  jwtService: IJwtService,
  roleProvider: IRoleProvider
): Router => {
  const router = Router();
  const authMiddleware = authenticate(jwtService, roleProvider);

  router.use(authMiddleware);

  router.get('/', requirePermission(Permission.USERS_READ), validateRequest(ListUsersQuerySchema, 'query'), userController.listUsers);
  router.get('/:id', requirePermission(Permission.USERS_READ), userController.getUserById);
  router.post('/', requirePermission(Permission.USERS_CREATE), validateRequest(CreateUserByAdminSchema), userController.createUser);
  router.patch('/:id', requirePermission(Permission.USERS_UPDATE), validateRequest(UpdateUserSchema), userController.updateUser);
  router.delete('/:id', requirePermission(Permission.USERS_DELETE), userController.deleteUser);

  router.post('/:id/activate', requirePermission(Permission.USERS_UPDATE), userController.activateUser);
  router.post('/:id/deactivate', requirePermission(Permission.USERS_UPDATE), userController.deactivateUser);

  router.get('/:id/roles', requirePermission(Permission.USERS_READ), userController.getUserRoles);
  router.post('/:id/roles', requireRole(Role.ADMIN, Role.OPERATIONS), validateRequest(AssignRoleSchema), userController.assignRole);
  router.delete('/:id/roles/:role', requireRole(Role.ADMIN, Role.OPERATIONS), userController.removeRole);

  return router;
};
