import { apiRequest } from '@core/service/api-client.service';
import type { SiteCreatePayload, SiteRecord, SiteUpdatePayload } from '@sites/model/sites.model';

export const SitesService = {
  async listSites(): Promise<SiteRecord[]> {
    return apiRequest<SiteRecord[]>('/api/v1/sites');
  },

  async getSite(siteId: string): Promise<SiteRecord> {
    return apiRequest<SiteRecord>(`/api/v1/sites/${siteId}`);
  },

  async createSite(payload: SiteCreatePayload): Promise<SiteRecord> {
    return apiRequest<SiteRecord>('/api/v1/sites', {
      method: 'POST',
      body: payload,
    });
  },

  async updateSite(siteId: string, payload: SiteUpdatePayload): Promise<SiteRecord> {
    return apiRequest<SiteRecord>(`/api/v1/sites/${siteId}`, {
      method: 'PATCH',
      body: payload,
    });
  },

  async deleteSite(siteId: string): Promise<void> {
    return apiRequest<void>(`/api/v1/sites/${siteId}`, {
      method: 'DELETE',
      responseType: 'void',
    });
  },
};
