import { IRoleProvider } from '../../application/interfaces/identity-provider.interface';
import { KeycloakClient } from './keycloak.client';
import { Role, Permission } from '../../domain/enums';
import { InternalServerError, NotFoundError } from '../../shared/errors/app.error';
import { logger } from '../../shared/utils/logger';

export class KeycloakRoleAdapter implements IRoleProvider {
  constructor(private readonly keycloakClient: KeycloakClient) {}

  public async assignRoleToUser(keycloakUserId: string, roleName: string): Promise<void> {
    const role = await this.getRoleByName(roleName);
    if (!role) {
      // Create realm role if it doesn't exist yet
      await this.createRealmRole(roleName);
    }
    const targetRole = role || (await this.getRoleByName(roleName))!;

    const response = await this.keycloakClient.adminRequest(
      `/users/${keycloakUserId}/role-mappings/realm`,
      {
        method: 'POST',
        body: JSON.stringify([
          {
            id: targetRole.id,
            name: targetRole.name,
          },
        ]),
      }
    );

    if (!response.ok) {
      logger.error(`Failed to assign role ${roleName} to user ${keycloakUserId}: ${response.status}`);
      throw new InternalServerError(`Failed to assign role ${roleName} to user`);
    }
  }

  public async removeRoleFromUser(keycloakUserId: string, roleName: string): Promise<void> {
    const role = await this.getRoleByName(roleName);
    if (!role) return;

    const response = await this.keycloakClient.adminRequest(
      `/users/${keycloakUserId}/role-mappings/realm`,
      {
        method: 'DELETE',
        body: JSON.stringify([
          {
            id: role.id,
            name: role.name,
          },
        ]),
      }
    );

    if (!response.ok) {
      logger.error(`Failed to remove role ${roleName} from user ${keycloakUserId}: ${response.status}`);
      throw new InternalServerError(`Failed to remove role ${roleName}`);
    }
  }

  public async getUserRoles(keycloakUserId: string): Promise<string[]> {
    const response = await this.keycloakClient.adminRequest(
      `/users/${keycloakUserId}/role-mappings/realm`
    );

    if (!response.ok) {
      if (response.status === 404) return [];
      logger.error(`Failed to fetch user roles for ${keycloakUserId}: ${response.status}`);
      throw new InternalServerError('Failed to fetch user roles');
    }

    const roles = (await response.json()) as any[];
    return roles.map((r) => r.name);
  }

  public async getRolePermissions(roleName: string): Promise<string[]> {
    const permissionsMap: Record<string, string[]> = {
      [Role.CUSTOMER]: [
        Permission.ORDERS_READ,
        Permission.ORDERS_CREATE,
        Permission.ORDERS_CANCEL,
        Permission.SHIPMENTS_READ,
        Permission.PAYMENTS_READ,
      ],
      [Role.DRIVER]: [
        Permission.DRIVERS_READ,
        Permission.ORDERS_READ,
        Permission.ORDERS_UPDATE,
        Permission.SHIPMENTS_READ,
        Permission.SHIPMENTS_UPDATE,
      ],
      [Role.MERCHANT]: [
        Permission.MERCHANTS_READ,
        Permission.ORDERS_READ,
        Permission.ORDERS_CREATE,
        Permission.ORDERS_UPDATE,
        Permission.ORDERS_CANCEL,
        Permission.SHIPMENTS_READ,
        Permission.SHIPMENTS_CREATE,
        Permission.PAYMENTS_READ,
        Permission.PAYMENTS_MANAGE,
      ],
      [Role.OPERATIONS]: [
        Permission.USERS_READ,
        Permission.ORDERS_READ,
        Permission.ORDERS_CREATE,
        Permission.ORDERS_UPDATE,
        Permission.ORDERS_CANCEL,
        Permission.SHIPMENTS_READ,
        Permission.SHIPMENTS_CREATE,
        Permission.SHIPMENTS_UPDATE,
        Permission.DRIVERS_READ,
        Permission.DRIVERS_MANAGE,
        Permission.DRIVERS_ASSIGN,
        Permission.MERCHANTS_READ,
        Permission.MERCHANTS_MANAGE,
        Permission.PAYMENTS_READ,
      ],
      [Role.SUPPORT]: [
        Permission.USERS_READ,
        Permission.ORDERS_READ,
        Permission.SHIPMENTS_READ,
        Permission.DRIVERS_READ,
        Permission.MERCHANTS_READ,
        Permission.PAYMENTS_READ,
      ],
      [Role.ADMIN]: Object.values(Permission),
    };

    return permissionsMap[roleName] || [];
  }

  private async getRoleByName(roleName: string): Promise<{ id: string; name: string } | null> {
    const response = await this.keycloakClient.adminRequest(`/roles/${encodeURIComponent(roleName)}`);
    if (response.status === 404) return null;
    if (!response.ok) return null;

    const data: any = await response.json();
    return { id: data.id, name: data.name };
  }

  private async createRealmRole(roleName: string): Promise<void> {
    const response = await this.keycloakClient.adminRequest('/roles', {
      method: 'POST',
      body: JSON.stringify({ name: roleName, description: `Logistics ${roleName} role` }),
    });

    if (!response.ok && response.status !== 409) {
      logger.error(`Failed to auto-create realm role ${roleName}: ${response.status}`);
    }
  }
}
