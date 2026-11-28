import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '@core/service/api-client.service';
import type { SiteAnalyticsResponse } from '@analytics/model/analytics.model';
import { AnalyticsService } from '@analytics/service/analytics.service';
import type { SiteRecord } from '@sites/model/sites.model';
import { SitesService } from '@sites/service/sites.service';

export function useAnalyticsViewModel(siteId: string) {
  const [site, setSite] = useState<SiteRecord | null>(null);
  const [analytics, setAnalytics] = useState<SiteAnalyticsResponse | null>(null);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!siteId) return;
    setLoading(true);
    setError(null);
    try {
      const [siteRow, analyticsPayload] = await Promise.all([
        SitesService.getSite(siteId),
        AnalyticsService.getSiteAnalytics(siteId, {
          dateFrom: dateFrom || undefined,
          dateTo: dateTo || undefined,
        }),
      ]);
      setSite(siteRow);
      setAnalytics(analyticsPayload);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'No se pudo cargar la analitica del sitio.');
    } finally {
      setLoading(false);
    }
  }, [siteId, dateFrom, dateTo]);

  useEffect(() => {
    void load();
  }, [load]);

  return {
    site,
    analytics,
    dateFrom,
    dateTo,
    loading,
    error,
    setDateFrom,
    setDateTo,
    reload: load,
  };
}
