import { AnalyticsService } from '@analytics/service/analytics.service';
import { SitesService } from '@sites/service/sites.service';
import type { DashboardSiteSummary } from '@dashboard/model/dashboard.model';

export const dashboardDataService = {
  async loadDashboardSites(): Promise<DashboardSiteSummary[]> {
    const sites = await SitesService.listSites();
    const summaries = await Promise.all(
      sites.map(async (site): Promise<DashboardSiteSummary> => {
        try {
          const analytics = await AnalyticsService.getSiteAnalytics(site.id);
          return { site, analytics };
        } catch {
          return { site, analytics: null };
        }
      }),
    );
    return summaries;
  },
};
