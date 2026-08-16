import { config } from '../config/env';
import { logger } from '../../shared/utils/logger';
import { InternalServerError } from '../../shared/errors/app.error';

export class KeycloakClient {
  private adminToken: string | null = null;
  private tokenExpiresAt: number = 0;

  private get baseUrl(): string {
    return config.KEYCLOAK_BASE_URL.replace(/\/$/, '');
  }

  private get realm(): string {
    return config.KEYCLOAK_REALM;
  }

  public get tokenEndpoint(): string {
    return `${this.baseUrl}/realms/${this.realm}/protocol/openid-connect/token`;
  }

  public get logoutEndpoint(): string {
    return `${this.baseUrl}/realms/${this.realm}/protocol/openid-connect/logout`;
  }

  public get adminRealmUrl(): string {
    return `${this.baseUrl}/admin/realms/${this.realm}`;
  }

  public async getAdminToken(): Promise<string> {
    const now = Math.floor(Date.now() / 1000);
    if (this.adminToken && this.tokenExpiresAt > now + 30) {
      return this.adminToken;
    }

    try {
      const params = new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: config.KEYCLOAK_CLIENT_ID,
        client_secret: config.KEYCLOAK_CLIENT_SECRET,
      });

      const response = await fetch(this.tokenEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: params.toString(),
      });

      if (!response.ok) {
        const errorText = await response.text();
        logger.error(`Failed to acquire Keycloak Admin Token: ${response.status} ${errorText}`);
        throw new InternalServerError('Failed to authenticate with Identity Provider');
      }

      const data: any = await response.json();
      this.adminToken = data.access_token;
      this.tokenExpiresAt = now + (data.expires_in || 300);
      return this.adminToken!;
    } catch (error: any) {
      logger.error(`Keycloak client credentials error: ${error.message}`);
      throw error instanceof InternalServerError ? error : new InternalServerError('Identity Provider connection error');
    }
  }

  public async adminRequest(path: string, options: RequestInit = {}): Promise<Response> {
    const token = await this.getAdminToken();
    const url = path.startsWith('http') ? path : `${this.adminRealmUrl}${path.startsWith('/') ? path : '/' + path}`;

    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> || {}),
    };

    return fetch(url, { ...options, headers });
  }
}
