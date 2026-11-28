import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ApiError } from '@core/service/api-client.service';
import type { ApiKeyCreatedRecord, ApiKeyRecord } from '@settings/model/settings.model';
import { SettingsService } from '@settings/service/settings.service';

export function useApiKeysViewModel(onNotify: (msg: string) => void) {
  const [keys, setKeys] = useState<ApiKeyRecord[]>([]);
  const [newlyCreatedKey, setNewlyCreatedKey] = useState<ApiKeyCreatedRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [scopesInput, setScopesInput] = useState('sites:read,documents:read');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await SettingsService.listApiKeys();
      setKeys(rows);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'No se pudieron cargar las API Keys.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const createKey = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const scopes = scopesInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const created = await SettingsService.createApiKey(
        name.trim(),
        scopes.length > 0 ? scopes : ['sites:read'],
      );
      setNewlyCreatedKey(created);
      setName('');
      onNotify('API Key generada. Copiala ahora porque no volvera a mostrarse.');
      void load();
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Error creando la API Key.');
    } finally {
      setSubmitting(false);
    }
  };

  const revokeKey = async (keyId: string) => {
    try {
      const updated = await SettingsService.revokeApiKey(keyId);
      setKeys((prev) => prev.map((k) => (k.id === keyId ? updated : k)));
      onNotify('API Key revocada.');
    } catch (err) {
      onNotify(err instanceof ApiError ? err.detail : 'Error revocando API Key.');
    }
  };

  const copyNewKey = async () => {
    if (!newlyCreatedKey) return;
    try {
      await navigator.clipboard.writeText(newlyCreatedKey.raw_key);
      onNotify('API Key copiada al portapapeles.');
    } catch {
      onNotify('No se pudo copiar automaticamente; selecciona y copia manualmente.');
    }
  };

  return {
    keys,
    newlyCreatedKey,
    loading,
    error,
    name,
    scopesInput,
    submitting,
    setName,
    setScopesInput,
    createKey,
    revokeKey,
    copyNewKey,
    dismissCreatedKey: () => setNewlyCreatedKey(null),
  };
}
