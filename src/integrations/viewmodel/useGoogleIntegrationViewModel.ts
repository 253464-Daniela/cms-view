import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ApiError } from '@core/service/api-client.service';
import type { IntegrationRecord } from '@integrations/model/integrations.model';
import { IntegrationsService } from '@integrations/service/integrations.service';
import type { SiteRecord } from '@sites/model/sites.model';
import { SitesService } from '@sites/service/sites.service';

export function useGoogleIntegrationViewModel(onNotify: (msg: string) => void) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [googleIntegration, setGoogleIntegration] = useState<IntegrationRecord | null>(null);
  const [sites, setSites] = useState<SiteRecord[]>([]);
  const [selectedSiteId, setSelectedSiteId] = useState('');
  const [ga4MeasurementId, setGa4MeasurementId] = useState('');
  const [ga4PropertyId, setGa4PropertyId] = useState('');
  const [gscSiteUrl, setGscSiteUrl] = useState('');

  const [loading, setLoading] = useState(true);
  const [savingBinding, setSavingBinding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const syncFormFromSite = (site: SiteRecord | undefined) => {
    setGa4MeasurementId(site?.ga4_measurement_id ?? '');
    setGa4PropertyId(site?.ga4_property_id ?? '');
    setGscSiteUrl(site?.gsc_site_url ?? '');
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [intRows, siteRows] = await Promise.all([
        IntegrationsService.listIntegrations('google'),
        SitesService.listSites(),
      ]);
      setGoogleIntegration(intRows[0] ?? null);
      setSites(siteRows);
      if (siteRows.length > 0) {
        const target = siteRows.find((s) => s.id === selectedSiteId) ?? siteRows[0];
        setSelectedSiteId(target.id);
        syncFormFromSite(target);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Error cargando integracion con Google.');
    } finally {
      setLoading(false);
    }
  }, [selectedSiteId]);

  useEffect(() => {
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    if (!code) {
      void load();
      return;
    }

    setLoading(true);
    IntegrationsService.completeGoogleCallback(code, state)
      .then((saved) => {
        setGoogleIntegration(saved);
        onNotify('Google OAuth conectado correctamente.');
        searchParams.delete('code');
        searchParams.delete('state');
        setSearchParams(searchParams, { replace: true });
      })
      .catch((err) => {
        setError(err instanceof ApiError ? err.detail : 'Fallo el callback OAuth de Google.');
      })
      .finally(() => {
        void load();
      });
  }, [searchParams, setSearchParams, load, onNotify]);

  const handleSelectSite = (siteId: string) => {
    setSelectedSiteId(siteId);
    syncFormFromSite(sites.find((s) => s.id === siteId));
  };

  const connectGoogle = async () => {
    setError(null);
    try {
      const auth = await IntegrationsService.startGoogleAuthorize();
      window.location.assign(auth.authorization_url);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'No se pudo iniciar Google OAuth.');
    }
  };

  const revokeGoogle = async () => {
    try {
      await IntegrationsService.revokeGoogle();
      setGoogleIntegration(null);
      onNotify('Conexion con Google revocada.');
    } catch (err) {
      onNotify(err instanceof ApiError ? err.detail : 'Error al revocar Google OAuth.');
    }
  };

  const bindSite = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedSiteId) return;
    setSavingBinding(true);
    setError(null);
    try {
      const updated = await IntegrationsService.bindGoogleSite(selectedSiteId, {
        ga4_measurement_id: ga4MeasurementId.trim() || null,
        ga4_property_id: ga4PropertyId.trim() || null,
        gsc_site_url: gscSiteUrl.trim() || null,
      });
      setSites((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      onNotify(`Propiedades GA4 / Search Console vinculadas a ${updated.name}.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Error vinculando propiedades de Google.');
    } finally {
      setSavingBinding(false);
    }
  };

  return {
    googleIntegration,
    sites,
    selectedSiteId,
    ga4MeasurementId,
    ga4PropertyId,
    gscSiteUrl,
    loading,
    savingBinding,
    error,
    handleSelectSite,
    setGa4MeasurementId,
    setGa4PropertyId,
    setGscSiteUrl,
    connectGoogle,
    revokeGoogle,
    bindSite,
  };
}
