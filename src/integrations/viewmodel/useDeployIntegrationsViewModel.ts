import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ApiError } from '@core/service/api-client.service';
import type { IntegrationRecord } from '@integrations/model/integrations.model';
import { IntegrationsService } from '@integrations/service/integrations.service';

export function useDeployIntegrationsViewModel(onNotify: (msg: string) => void) {
  const [integrations, setIntegrations] = useState<IntegrationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [provider, setProvider] = useState<'github' | 'webhook'>('github');
  const [accessToken, setAccessToken] = useState('');
  const [owner, setOwner] = useState('');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [webhookSecret, setWebhookSecret] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await IntegrationsService.listIntegrations();
      setIntegrations(rows.filter((item) => item.provider !== 'google'));
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'No se pudieron cargar las integraciones.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const created = await IntegrationsService.createIntegration({
        provider,
        access_token: accessToken.trim() || null,
        webhook_secret: webhookSecret.trim() || null,
        metadata:
          provider === 'github' && owner.trim()
            ? { owner: owner.trim() }
            : provider === 'webhook' && webhookUrl.trim()
              ? { webhook_url: webhookUrl.trim() }
              : null,
      });
      setIntegrations((prev) => [created, ...prev]);
      setAccessToken('');
      setOwner('');
      setWebhookUrl('');
      setWebhookSecret('');
      onNotify(`Integracion ${created.provider} guardada y cifrada.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Error guardando integracion.');
    } finally {
      setSubmitting(false);
    }
  };

  const remove = async (id: string) => {
    try {
      await IntegrationsService.deleteIntegration(id);
      setIntegrations((prev) => prev.filter((item) => item.id !== id));
      onNotify('Integracion eliminada.');
    } catch (err) {
      onNotify(err instanceof ApiError ? err.detail : 'Error eliminando integracion.');
    }
  };

  return {
    integrations,
    loading,
    error,
    provider,
    accessToken,
    owner,
    webhookUrl,
    webhookSecret,
    submitting,
    setProvider,
    setAccessToken,
    setOwner,
    setWebhookUrl,
    setWebhookSecret,
    submit,
    remove,
  };
}
