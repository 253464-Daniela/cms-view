import { apiRequest } from '@core/service/api-client.service';
import type { SiteRecord } from '@sites/model/sites.model';
import type {
  GoogleAuthorizeResponse,
  GoogleSiteBindingPayload,
  IntegrationCreatePayload,
  IntegrationRecord,
} from '@integrations/model/integrations.model';

export const IntegrationsService = {
  async listIntegrations(provider?: string): Promise<IntegrationRecord[]> {
    const query = provider ? `?provider=${encodeURIComponent(provider)}` : '';
    return apiRequest<IntegrationRecord[]>(`/api/v1/integrations${query}`);
  },

  async createIntegration(payload: IntegrationCreatePayload): Promise<IntegrationRecord> {
    return apiRequest<IntegrationRecord>('/api/v1/integrations', {
      method: 'POST',
      body: payload,
    });
  },

  async deleteIntegration(integrationId: string): Promise<void> {
    return apiRequest<void>(`/api/v1/integrations/${integrationId}`, {
      method: 'DELETE',
      responseType: 'void',
    });
  },

  async startGoogleAuthorize(state?: string): Promise<GoogleAuthorizeResponse> {
    const query = state ? `?state=${encodeURIComponent(state)}` : '';
    return apiRequest<GoogleAuthorizeResponse>(`/api/v1/integrations/google/authorize${query}`);
  },

  async completeGoogleCallback(code: string, state?: string | null): Promise<IntegrationRecord> {
    return apiRequest<IntegrationRecord>('/api/v1/integrations/google/callback', {
      method: 'POST',
      body: { code, state: state ?? null },
    });
  },

  async revokeGoogle(): Promise<void> {
    return apiRequest<void>('/api/v1/integrations/google', {
      method: 'DELETE',
      responseType: 'void',
    });
  },

  async bindGoogleSite(siteId: string, payload: GoogleSiteBindingPayload): Promise<SiteRecord> {
    return apiRequest<SiteRecord>(`/api/v1/integrations/google/sites/${siteId}`, {
      method: 'POST',
      body: payload,
    });
  },
};
