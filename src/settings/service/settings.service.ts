import { apiRequest } from '@core/service/api-client.service';
import type { UserPublic, UserRole } from '@auth/model/auth.model';
import type {
  AdminUserCreatePayload,
  ApiKeyCreatedRecord,
  ApiKeyRecord,
  AuditLogEntry,
} from '@settings/model/settings.model';

export const SettingsService = {
  async listUsers(): Promise<UserPublic[]> {
    return apiRequest<UserPublic[]>('/api/v1/users');
  },

  async createUser(payload: AdminUserCreatePayload): Promise<UserPublic> {
    return apiRequest<UserPublic>('/api/v1/users', {
      method: 'POST',
      body: payload,
    });
  },

  async updateUserRole(userId: string, role: UserRole): Promise<UserPublic> {
    return apiRequest<UserPublic>(`/api/v1/users/${userId}/role`, {
      method: 'PATCH',
      body: { role },
    });
  },

  async listAuditLogs(limit = 50): Promise<AuditLogEntry[]> {
    return apiRequest<AuditLogEntry[]>(`/api/v1/audit-logs?limit=${limit}`);
  },

  async listApiKeys(): Promise<ApiKeyRecord[]> {
    return apiRequest<ApiKeyRecord[]>('/api/v1/api-keys');
  },

  async createApiKey(name: string, scopes: string[]): Promise<ApiKeyCreatedRecord> {
    return apiRequest<ApiKeyCreatedRecord>('/api/v1/api-keys', {
      method: 'POST',
      body: { name, scopes },
    });
  },

  async revokeApiKey(keyId: string): Promise<ApiKeyRecord> {
    return apiRequest<ApiKeyRecord>(`/api/v1/api-keys/${keyId}/revoke`, {
      method: 'POST',
    });
  },
};
