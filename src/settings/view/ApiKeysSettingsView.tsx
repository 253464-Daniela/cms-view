import { useApiKeysViewModel } from '@settings/viewmodel/useApiKeysViewModel';
import '@shared/view/admin-pages.css';

interface ApiKeysSettingsViewProps {
  onNotify: (msg: string) => void;
}

export function ApiKeysSettingsView({ onNotify }: ApiKeysSettingsViewProps) {
  const vm = useApiKeysViewModel(onNotify);

  return (
    <div className="page-container">
      <header className="page-header">
        <div>
          <span className="page-eyebrow">Administracion · API Publica</span>
          <h1>API Keys de lectura (/api/v1/public)</h1>
          <p>El secreto completo solo se muestra una vez tras su creacion; en servidor solo se guarda SHA-256.</p>
        </div>
      </header>

      {vm.error && <div className="inline-alert error" role="alert">{vm.error}</div>}

      {vm.newlyCreatedKey && (
        <div className="secret-reveal-box" role="status">
          <div>
            <strong>Clave generada ({vm.newlyCreatedKey.name}): </strong>
            <code>{vm.newlyCreatedKey.raw_key}</code>
          </div>
          <div className="header-actions">
            <button type="button" className="btn-primary" onClick={() => void vm.copyNewKey()}>
              Copiar clave
            </button>
            <button type="button" className="btn-secondary" onClick={vm.dismissCreatedKey}>
              Ocultar
            </button>
          </div>
        </div>
      )}

      <form className="panel-card form-grid" onSubmit={vm.createKey}>
        <div className="field-group">
          <label htmlFor="apikey-name">Nombre de la clave</label>
          <input
            id="apikey-name"
            required
            value={vm.name}
            onChange={(e) => vm.setName(e.target.value)}
            placeholder="Astro Headless Build"
          />
        </div>
        <div className="field-group">
          <label htmlFor="apikey-scopes">Scopes (separados por coma)</label>
          <input
            id="apikey-scopes"
            value={vm.scopesInput}
            onChange={(e) => vm.setScopesInput(e.target.value)}
            placeholder="sites:read,documents:read"
          />
        </div>
        <div className="form-actions field-full">
          <button type="submit" className="btn-primary" disabled={vm.submitting}>
            {vm.submitting ? 'Generando...' : 'Generar API Key'}
          </button>
        </div>
      </form>

      <section className="panel-card">
        <h2>Claves emitidas ({vm.keys.length})</h2>
        {vm.loading ? (
          <p className="muted-text">Cargando API Keys...</p>
        ) : vm.keys.length === 0 ? (
          <p className="muted-text">Aun no hay API Keys registradas.</p>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Prefijo</th>
                  <th>Scopes</th>
                  <th>Estado</th>
                  <th>Accion</th>
                </tr>
              </thead>
              <tbody>
                {vm.keys.map((item) => {
                  const isRevoked = Boolean(item.revoked_at);
                  return (
                    <tr key={item.id}>
                      <td>{item.name}</td>
                      <td><code>{item.key_prefix}...</code></td>
                      <td>{item.scopes.join(', ')}</td>
                      <td>
                        <span className={`status-pill status-${isRevoked ? 'revoked' : 'active'}`}>
                          {isRevoked ? 'revocada' : 'activa'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn-danger"
                          disabled={isRevoked}
                          onClick={() => void vm.revokeKey(item.id)}
                        >
                          Revocar
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
