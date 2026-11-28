import { useGoogleIntegrationViewModel } from '@integrations/viewmodel/useGoogleIntegrationViewModel';
import '@shared/view/admin-pages.css';

interface GoogleIntegrationViewProps {
  onNotify: (msg: string) => void;
}

export function GoogleIntegrationView({ onNotify }: GoogleIntegrationViewProps) {
  const vm = useGoogleIntegrationViewModel(onNotify);

  return (
    <div className="page-container">
      <header className="page-header">
        <div>
          <span className="page-eyebrow">Administracion · Google Access</span>
          <h1>Google Analytics 4 y Search Console</h1>
          <p>Los tokens OAuth se guardan cifrados exclusivamente en cms-core-api.</p>
        </div>
      </header>

      {vm.error && <div className="inline-alert error" role="alert">{vm.error}</div>}

      <section className="panel-card">
        <h2>Estado OAuth 2.0</h2>
        {vm.loading ? (
          <p className="muted-text">Comprobando estado OAuth...</p>
        ) : vm.googleIntegration?.has_access_token ? (
          <div className="header-actions">
            <span className="status-pill status-active">Conectado</span>
            <span className="muted-text">
              Scopes: {(vm.googleIntegration.scopes ?? []).join(', ') || 'analytics.readonly, webmasters.readonly'}
            </span>
            <button type="button" className="btn-danger" onClick={() => void vm.revokeGoogle()}>
              Revocar acceso Google
            </button>
          </div>
        ) : (
          <div className="header-actions">
            <span className="status-pill status-pending">No conectado</span>
            <button type="button" className="btn-primary" onClick={() => void vm.connectGoogle()}>
              Conectar cuenta de Google
            </button>
          </div>
        )}
      </section>

      <form className="panel-card form-grid" onSubmit={vm.bindSite}>
        <h2 className="field-full">Vincular propiedades GA4 / GSC por sitio</h2>
        <div className="field-group">
          <label htmlFor="google-site-select">Sitio</label>
          <select
            id="google-site-select"
            value={vm.selectedSiteId}
            onChange={(e) => vm.handleSelectSite(e.target.value)}
            disabled={vm.sites.length === 0}
          >
            {sitesOptions(vm.sites)}
          </select>
        </div>

        <div className="field-group">
          <label htmlFor="ga4-measurement">GA4 Measurement ID (PUBLIC_GA4_ID)</label>
          <input
            id="ga4-measurement"
            value={vm.ga4MeasurementId}
            onChange={(e) => vm.setGa4MeasurementId(e.target.value)}
            placeholder="G-XXXXXXXXXX"
          />
        </div>

        <div className="field-group">
          <label htmlFor="ga4-property">GA4 Property ID</label>
          <input
            id="ga4-property"
            value={vm.ga4PropertyId}
            onChange={(e) => vm.setGa4PropertyId(e.target.value)}
            placeholder="123456789"
          />
        </div>

        <div className="field-group">
          <label htmlFor="gsc-site-url">Search Console Site URL</label>
          <input
            id="gsc-site-url"
            value={vm.gscSiteUrl}
            onChange={(e) => vm.setGscSiteUrl(e.target.value)}
            placeholder="https://usuario.github.io/mi-sitio/"
          />
        </div>

        <div className="form-actions field-full">
          <button
            type="submit"
            className="btn-primary"
            disabled={vm.savingBinding || !vm.selectedSiteId}
          >
            {vm.savingBinding ? 'Guardando...' : 'Guardar vinculacion'}
          </button>
        </div>
      </form>
    </div>
  );
}

function sitesOptions(sites: { id: string; name: string; slug: string }[]) {
  if (sites.length === 0) {
    return <option value="">Sin sitios creados</option>;
  }
  return sites.map((site) => (
    <option key={site.id} value={site.id}>
      {site.name} ({site.slug})
    </option>
  ));
}
