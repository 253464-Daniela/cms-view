import type { SiteAnalyticsResponse } from '@analytics/model/analytics.model';
import type { SiteRecord } from '@sites/model/sites.model';

export interface DashboardSiteSummary {
  site: SiteRecord;
  analytics: SiteAnalyticsResponse | null;
}
