import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '@core/service/api-client.service';
import type { DeploymentRecord } from '@deployments/model/deployments.model';
import { DeploymentsService } from '@deployments/service/deployments.service';
import type { SiteRecord } from '@sites/model/sites.model';
import { SitesService } from '@sites/service/sites.service';

export function useDeploymentsViewModel(siteId: string, onNotify: (msg: string) => void) {
  const [site, setSite] = useState<SiteRecord | null>(null);
  const [deployments, setDeployments] = useState<DeploymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!siteId) return;
    setLoading(true);
    setError(null);
    try {
      const [siteData, deploymentRows] = await Promise.all([
        SitesService.getSite(siteId),
        DeploymentsService.listSiteDeployments(siteId),
      ]);
      setSite(siteData);
      setDeployments(deploymentRows);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'No se pudo cargar el historial de despliegues.');
    } finally {
      setLoading(false);
    }
  }, [siteId]);

  useEffect(() => {
    void load();
  }, [load]);

  const publishNow = useCallback(async () => {
    if (!siteId) return;
    setPublishing(true);
    try {
      const created = await DeploymentsService.publishSite(siteId, {
        change_summary: 'Publicacion manual desde cms-view',
      });
      setDeployments((prev) => [created, ...prev]);
      onNotify(`Despliegue iniciado (${created.status}).`);
      void load();
    } catch (err) {
      onNotify(err instanceof ApiError ? err.detail : 'No se pudo iniciar la publicacion.');
    } finally {
      setPublishing(false);
    }
  }, [siteId, load, onNotify]);

  return {
    site,
    deployments,
    loading,
    publishing,
    error,
    reload: load,
    publishNow,
  };
}
