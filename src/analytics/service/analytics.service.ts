import { apiRequest } from '@core/service/api-client.service';
import type {
  DocumentMetricsResponse,
  SiteAnalyticsResponse,
} from '@analytics/model/analytics.model';

function buildDateQuery(dateFrom?: string, dateTo?: string): string {
  const params = new URLSearchParams();
  if (dateFrom) params.set('date_from', dateFrom);
  if (dateTo) params.set('date_to', dateTo);
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export const AnalyticsService = {
  async getSiteAnalytics(
    siteId: string,
    filters: { dateFrom?: string; dateTo?: string } = {},
  ): Promise<SiteAnalyticsResponse> {
    const query = buildDateQuery(filters.dateFrom, filters.dateTo);
    return apiRequest<SiteAnalyticsResponse>(`/api/v1/sites/${siteId}/analytics${query}`);
  },

  async getDocumentMetrics(
    documentId: string,
    filters: { dateFrom?: string; dateTo?: string } = {},
  ): Promise<DocumentMetricsResponse> {
    const query = buildDateQuery(filters.dateFrom, filters.dateTo);
    return apiRequest<DocumentMetricsResponse>(`/api/v1/documents/${documentId}/metrics${query}`);
  },
};
