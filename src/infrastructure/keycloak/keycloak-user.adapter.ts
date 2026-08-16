import { IUserIdentityRepository, CreateIdentityParams, KeycloakUserIdentity } from '../../application/interfaces/identity-provider.interface';
import { KeycloakClient } from './keycloak.client';
import { ConflictError, UserNotFoundError, InternalServerError } from '../../shared/errors/app.error';
import { logger } from '../../shared/utils/logger';

export class KeycloakUserAdapter implements IUserIdentityRepository {
  constructor(private readonly keycloakClient: KeycloakClient) {}

  public async createIdentity(params: CreateIdentityParams): Promise<KeycloakUserIdentity> {
    const payload: any = {
      username: params.username,
      email: params.email,
      firstName: params.firstName,
      lastName: params.lastName,
      enabled: params.enabled ?? true,
      emailVerified: params.emailVerified ?? false,
      attributes: params.attributes || {},
    };

    if (params.password) {
      payload.credentials = [
        {
          type: 'password',
          value: params.password,
          temporary: false,
        },
      ];
    }

    const response = await this.keycloakClient.adminRequest('/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    if (response.status === 409) {
      throw new ConflictError('User identity with this email or username already exists in Keycloak');
    }

    if (!response.ok) {
      const errorText = await response.text();
      logger.error(`Keycloak user creation failed: ${response.status} ${errorText}`);
      throw new InternalServerError('Failed to create identity in Keycloak');
    }

    const locationHeader = response.headers.get('Location');
    let userId = '';
    if (locationHeader) {
      const parts = locationHeader.split('/');
      userId = parts[parts.length - 1];
    }

    if (!userId) {
      const existingUser = await this.getIdentityByEmail(params.email);
      if (!existingUser) {
        throw new InternalServerError('Keycloak created user but failed to retrieve user ID');
      }
      userId = existingUser.id;
    }

    return {
      id: userId,
      username: params.username,
      email: params.email,
      firstName: params.firstName,
      lastName: params.lastName,
      enabled: params.enabled ?? true,
      emailVerified: params.emailVerified ?? false,
      attributes: params.attributes,
    };
  }

  public async getIdentityById(id: string): Promise<KeycloakUserIdentity | null> {
    const response = await this.keycloakClient.adminRequest(`/users/${id}`);
    if (response.status === 404) return null;
    if (!response.ok) {
      logger.error(`Failed to fetch Keycloak user ${id}: ${response.status}`);
      throw new InternalServerError('Error fetching user identity from Keycloak');
    }

    const data: any = await response.json();
    return this.mapToKeycloakUserIdentity(data);
  }

  public async getIdentityByEmail(email: string): Promise<KeycloakUserIdentity | null> {
    const response = await this.keycloakClient.adminRequest(`/users?email=${encodeURIComponent(email)}&exact=true`);
    if (!response.ok) return null;

    const users = (await response.json()) as any[];
    if (!users || users.length === 0) return null;
    return this.mapToKeycloakUserIdentity(users[0]);
  }

  public async updateIdentity(id: string, params: Partial<CreateIdentityParams>): Promise<void> {
    const payload: any = {};
    if (params.firstName !== undefined) payload.firstName = params.firstName;
    if (params.lastName !== undefined) payload.lastName = params.lastName;
    if (params.email !== undefined) payload.email = params.email;
    if (params.enabled !== undefined) payload.enabled = params.enabled;
    if (params.emailVerified !== undefined) payload.emailVerified = params.emailVerified;
    if (params.attributes) payload.attributes = params.attributes;

    const response = await this.keycloakClient.adminRequest(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      if (response.status === 404) throw new UserNotFoundError('Keycloak user identity not found');
      logger.error(`Failed to update Keycloak user ${id}: ${response.status}`);
      throw new InternalServerError('Failed to update Keycloak user identity');
    }
  }

  public async deleteIdentity(id: string): Promise<void> {
    const response = await this.keycloakClient.adminRequest(`/users/${id}`, {
      method: 'DELETE',
    });

    if (!response.ok && response.status !== 404) {
      logger.error(`Failed to delete Keycloak user ${id}: ${response.status}`);
      throw new InternalServerError('Failed to delete Keycloak user identity');
    }
  }

  public async setUserEnabled(id: string, enabled: boolean): Promise<void> {
    await this.updateIdentity(id, { enabled });
  }

  private mapToKeycloakUserIdentity(data: any): KeycloakUserIdentity {
    return {
      id: data.id,
      username: data.username || data.email,
      email: data.email,
      firstName: data.firstName || '',
      lastName: data.lastName || '',
      enabled: data.enabled ?? true,
      emailVerified: data.emailVerified ?? false,
      attributes: data.attributes,
    };
  }
}
