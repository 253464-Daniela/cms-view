import { apiRequest } from '@core/service/api-client.service';
import type { DeploymentRecord, PublishPayload } from '@deployments/model/deployments.model';

export const DeploymentsService = {
  async listSiteDeployments(siteId: string): Promise<DeploymentRecord[]> {
    return apiRequest<DeploymentRecord[]>(`/api/v1/sites/${siteId}/deployments`);
  },

  async publishSite(siteId: string, payload: PublishPayload = {}): Promise<DeploymentRecord> {
    return apiRequest<DeploymentRecord>(`/api/v1/sites/${siteId}/publish`, {
      method: 'POST',
      body: payload,
      timeoutMs: 45000,
    });
  },

  async publishDocument(documentId: string, payload: PublishPayload = {}): Promise<DeploymentRecord> {
    return apiRequest<DeploymentRecord>(`/api/v1/documents/${documentId}/publish`, {
      method: 'POST',
      body: payload,
      timeoutMs: 45000,
    });
  },
};
