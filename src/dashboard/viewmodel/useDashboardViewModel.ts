import { useCallback, useEffect, useMemo, useState } from 'react';
import { ApiError } from '@core/service/api-client.service';
import type { DashboardSiteSummary } from '@dashboard/model/dashboard.model';
import { dashboardDataService } from '@dashboard/service/dashboard-data.service';
import { SitesService } from '@sites/service/sites.service';

export function useDashboardViewModel() {
  const [items, setItems] = useState<DashboardSiteSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await dashboardDataService.loadDashboardSites();
      setItems(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'No se pudieron cargar los sitios desde cms-core-api.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filteredItems = useMemo(() => {
    if (statusFilter === 'all') return items;
    return items.filter((entry) => entry.site.status === statusFilter);
  }, [items, statusFilter]);

  const kpis = useMemo(() => {
    const totalSites = items.length;
    const liveSites = items.filter((entry) => entry.site.status === 'live').length;
    const totalBeaconViews = items.reduce(
      (sum, entry) => sum + Number(entry.analytics?.beacon?.views_total ?? 0),
      0,
    );
    const totalBeaconVisitors = items.reduce(
      (sum, entry) => sum + Number(entry.analytics?.beacon?.unique_visitors ?? 0),
      0,
    );
    return {
      totalSites,
      liveSites,
      totalBeaconViews,
      totalBeaconVisitors,
    };
  }, [items]);

  const deleteSite = useCallback(async (siteId: string) => {
    setError(null);
    try {
      await SitesService.deleteSite(siteId);
      setItems((prev) => prev.filter((entry) => entry.site.id !== siteId));
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'No se pudo eliminar el sitio.');
    }
  }, []);

  return {
    items: filteredItems,
    allCount: items.length,
    loading,
    error,
    statusFilter,
    kpis,
    setStatusFilter,
    reload: load,
    deleteSite,
  };
}
