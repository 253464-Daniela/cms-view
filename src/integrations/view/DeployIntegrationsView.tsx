import { useDeployIntegrationsViewModel } from '@integrations/viewmodel/useDeployIntegrationsViewModel';
import '@shared/view/admin-pages.css';

interface DeployIntegrationsViewProps {
  onNotify: (msg: string) => void;
}

export function DeployIntegrationsView({ onNotify }: DeployIntegrationsViewProps) {
  const vm = useDeployIntegrationsViewModel(onNotify);

  return (
    <div className="page-container">
      <header className="page-header">
        <div>
          <span className="page-eyebrow">Administracion · Despliegue</span>
          <h1>Integraciones GitHub y Webhooks</h1>
          <p>Los tokens PAT y secretos HMAC se cifran con AES-256-GCM en cms-core-api y nunca se muestran en claro.</p>
        </div>
      </header>

      {vm.error && <div className="inline-alert error" role="alert">{vm.error}</div>}

      <form className="panel-card form-grid" onSubmit={vm.submit}>
        <div className="field-group">
          <label htmlFor="int-provider">Proveedor</label>
          <select
            id="int-provider"
            value={vm.provider}
            onChange={(e) => vm.setProvider(e.target.value as 'github' | 'webhook')}
          >
            <option value="github">GitHub (PAT para repository_dispatch)</option>
            <option value="webhook">Webhook externo firmado HMAC-SHA256</option>
          </select>
        </div>

        {vm.provider === 'github' ? (
          <>
            <div className="field-group">
              <label htmlFor="int-owner">GitHub Owner (Usuario u Organizacion)</label>
              <input
                id="int-owner"
                type="text"
                required
                value={vm.owner}
                onChange={(e) => vm.setOwner(e.target.value)}
                placeholder="ej. 253464-Daniela"
              />
            </div>

            <div className="field-group">
              <label htmlFor="int-token">GitHub Personal Access Token (PAT)</label>
              <input
                id="int-token"
                type="password"
                required
                value={vm.accessToken}
                onChange={(e) => vm.setAccessToken(e.target.value)}
                placeholder="github_pat_..."
              />
            </div>
          </>
        ) : (
          <div className="field-group">
            <label htmlFor="int-webhook-url">Webhook URL destino</label>
            <input
              id="int-webhook-url"
              type="url"
              required
              value={vm.webhookUrl}
              onChange={(e) => vm.setWebhookUrl(e.target.value)}
              placeholder="https://ci.mi-dominio.com/hook"
            />
          </div>
        )}

        <div className="field-group">
          <label htmlFor="int-secret">Secreto HMAC-SHA256 (opcional / recomendado)</label>
          <input
            id="int-secret"
            type="password"
            value={vm.webhookSecret}
            onChange={(e) => vm.setWebhookSecret(e.target.value)}
            placeholder="Secreto compartido para callbacks"
          />
        </div>

        <div className="form-actions field-full">
          <button type="submit" className="btn-primary" disabled={vm.submitting}>
            {vm.submitting ? 'Guardando...' : 'Guardar integracion'}
          </button>
        </div>
      </form>

      <section className="panel-card">
        <h2>Integraciones configuradas ({vm.integrations.length})</h2>
        {vm.loading ? (
          <p className="muted-text">Cargando integraciones...</p>
        ) : vm.integrations.length === 0 ? (
          <p className="muted-text">Sin integraciones de despliegue registradas.</p>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Proveedor</th>
                  <th>Token almacenado</th>
                  <th>Metadata</th>
                  <th>Actualizado</th>
                  <th>Accion</th>
                </tr>
              </thead>
              <tbody>
                {vm.integrations.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.provider}</strong></td>
                    <td>
                      <span className={`status-pill status-${item.has_access_token ? 'active' : 'pending'}`}>
                        {item.has_access_token ? 'cifrado' : 'sin token'}
                      </span>
                    </td>
                    <td><code>{item.metadata ? JSON.stringify(item.metadata) : '—'}</code></td>
                    <td>{new Date(item.updated_at).toLocaleString()}</td>
                    <td>
                      <button
                        type="button"
                        className="btn-danger"
                        onClick={() => void vm.remove(item.id)}
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
