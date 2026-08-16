import { IIdentityProvider, TokenResponse } from '../../application/interfaces/identity-provider.interface';
import { KeycloakClient } from './keycloak.client';
import { config } from '../config/env';
import { InvalidCredentialsError, InvalidTokenError, InternalServerError, UserNotFoundError } from '../../shared/errors/app.error';
import { logger } from '../../shared/utils/logger';

export class KeycloakAuthAdapter implements IIdentityProvider {
  constructor(private readonly keycloakClient: KeycloakClient) {}

  public async login(username: string, password: string): Promise<TokenResponse> {
    try {
      const params = new URLSearchParams({
        grant_type: 'password',
        client_id: config.KEYCLOAK_CLIENT_ID,
        client_secret: config.KEYCLOAK_CLIENT_SECRET,
        username,
        password,
      });

      const response = await fetch(this.keycloakClient.tokenEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: params.toString(),
      });

      if (!response.ok) {
        const errorData: any = await response.json().catch(() => ({}));
        logger.warn(`Login failed for user ${username}: ${errorData.error_description || response.statusText}`);
        throw new InvalidCredentialsError('Invalid username or password');
      }

      const data: any = await response.json();
      return {
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        expiresIn: data.expires_in,
        refreshExpiresIn: data.refresh_expires_in,
        tokenType: data.token_type,
      };
    } catch (error: any) {
      if (error instanceof InvalidCredentialsError) throw error;
      logger.error(`Keycloak login exception: ${error.message}`);
      throw new InternalServerError('Authentication service unavailable');
    }
  }

  public async refreshToken(refreshToken: string): Promise<TokenResponse> {
    try {
      const params = new URLSearchParams({
        grant_type: 'refresh_token',
        client_id: config.KEYCLOAK_CLIENT_ID,
        client_secret: config.KEYCLOAK_CLIENT_SECRET,
        refresh_token: refreshToken,
      });

      const response = await fetch(this.keycloakClient.tokenEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: params.toString(),
      });

      if (!response.ok) {
        throw new InvalidTokenError('Invalid or expired refresh token');
      }

      const data: any = await response.json();
      return {
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        expiresIn: data.expires_in,
        refreshExpiresIn: data.refresh_expires_in,
        tokenType: data.token_type,
      };
    } catch (error: any) {
      if (error instanceof InvalidTokenError) throw error;
      logger.error(`Keycloak token refresh error: ${error.message}`);
      throw new InternalServerError('Failed to refresh token');
    }
  }

  public async logout(refreshToken: string): Promise<void> {
    try {
      const params = new URLSearchParams({
        client_id: config.KEYCLOAK_CLIENT_ID,
        client_secret: config.KEYCLOAK_CLIENT_SECRET,
        refresh_token: refreshToken,
      });

      await fetch(this.keycloakClient.logoutEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: params.toString(),
      });
    } catch (error: any) {
      logger.warn(`Logout request warning: ${error.message}`);
    }
  }

  public async sendPasswordResetEmail(keycloakUserId: string): Promise<void> {
    const response = await this.keycloakClient.adminRequest(
      `/users/${keycloakUserId}/execute-actions-email`,
      {
        method: 'PUT',
        body: JSON.stringify(['UPDATE_PASSWORD']),
      }
    );

    if (!response.ok) {
      if (response.status === 404) throw new UserNotFoundError('User identity not found');
      logger.error(`Failed to send password reset email: ${response.status}`);
      throw new InternalServerError('Failed to trigger password reset email');
    }
  }

  public async resetPassword(keycloakUserId: string, newPassword: string): Promise<void> {
    const response = await this.keycloakClient.adminRequest(
      `/users/${keycloakUserId}/reset-password`,
      {
        method: 'PUT',
        body: JSON.stringify({
          type: 'password',
          value: newPassword,
          temporary: false,
        }),
      }
    );

    if (!response.ok) {
      if (response.status === 404) throw new UserNotFoundError('User identity not found');
      logger.error(`Failed to reset password: ${response.status}`);
      throw new InternalServerError('Failed to reset user password');
    }
  }

  public async verifyEmail(keycloakUserId: string): Promise<void> {
    const response = await this.keycloakClient.adminRequest(
      `/users/${keycloakUserId}`,
      {
        method: 'PUT',
        body: JSON.stringify({ emailVerified: true }),
      }
    );

    if (!response.ok) {
      if (response.status === 404) throw new UserNotFoundError('User identity not found');
      logger.error(`Failed to mark email verified: ${response.status}`);
      throw new InternalServerError('Failed to verify user email');
    }
  }

  public async sendVerificationEmail(keycloakUserId: string): Promise<void> {
    const response = await this.keycloakClient.adminRequest(
      `/users/${keycloakUserId}/send-verify-email`,
      { method: 'PUT' }
    );

    if (!response.ok) {
      if (response.status === 404) throw new UserNotFoundError('User identity not found');
      logger.error(`Failed to send verification email: ${response.status}`);
      throw new InternalServerError('Failed to send verification email');
    }
  }
}
