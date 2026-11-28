import { Link } from 'react-router-dom';
import { useAuth } from '@auth/viewmodel/useAuth';
import { useDashboardViewModel } from '@dashboard/viewmodel/useDashboardViewModel';
import '@shared/view/admin-pages.css';

export function DashboardView() {
  const { canEdit } = useAuth();
  const vm = useDashboardViewModel();

  return (
    <div className="page-container">
      <header className="page-header">
        <div>
          <span className="page-eyebrow">Workspace Multi-Sitio</span>
          <h1>Dashboard Global</h1>
          <p>Estado en vivo de tus sitios estaticos, despliegues y resumen real por fuente (BR-01/BR-02).</p>
        </div>
        <div className="header-actions">
          <select
            aria-label="Filtrar por estado"
            value={vm.statusFilter}
            onChange={(e) => vm.setStatusFilter(e.target.value)}
            style={{
              padding: '8px 12px',
              borderRadius: 'var(--r-md)',
              border: '1px solid var(--border-subtle)',
              background: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
            }}
          >
            <option value="all">Todos ({vm.allCount})</option>
            <option value="live">Live</option>
            <option value="building">Building</option>
            <option value="draft">Draft</option>
            <option value="error">Error</option>
          </select>
          <button type="button" className="btn-secondary" onClick={() => void vm.reload()}>
            Actualizar
          </button>
          {canEdit && (
            <Link className="btn-primary" to="/sites/new">
              + Nuevo sitio
            </Link>
          )}
        </div>
      </header>

      <section className="kpi-row" style={{ marginTop: 0 }}>
        <div className="kpi-box">
          <span className="kpi-label">Sitios administrados</span>
          <span className="kpi-val">{vm.kpis.totalSites}</span>
        </div>
        <div className="kpi-box">
          <span className="kpi-label">Despliegues Live</span>
          <span className="kpi-val">{vm.kpis.liveSites}</span>
        </div>
        <div className="kpi-box">
          <span className="kpi-label">Vistas totales (Beacon 1st-party)</span>
          <span className="kpi-val">{vm.kpis.totalBeaconViews}</span>
        </div>
        <div className="kpi-box">
          <span className="kpi-label">Visitantes unicos (Beacon 1st-party)</span>
          <span className="kpi-val">{vm.kpis.totalBeaconVisitors}</span>
        </div>
      </section>

      {vm.error && <div className="inline-alert error" role="alert">{vm.error}</div>}

      {vm.loading ? (
        <div className="panel-card">
          <p className="muted-text">Cargando sitios desde cms-core-api...</p>
        </div>
      ) : vm.items.length === 0 ? (
        <div className="panel-card">
          <h2>No hay sitios todavia</h2>
          <p className="muted-text">
            {canEdit
              ? 'Crea tu primer sitio Astro Landing o Blog para empezar a redactar y publicar.'
              : 'Solicita a un editor o administrador que cree el primer sitio.'}
          </p>
          {canEdit && (
            <Link className="btn-primary" to="/sites/new">
              Crear primer sitio
            </Link>
          )}
        </div>
      ) : (
        <div className="cards-grid">
          {vm.items.map(({ site, analytics }) => {
            const beaconViews = analytics?.beacon?.views_total ?? 0;
            const ga4Status = analytics?.ga4?.status ?? 'not_configured';
            const uptimeStatus = analytics?.uptime?.status ?? 'not_configured';

            return (
              <article className="panel-card" key={site.id} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="header-actions" style={{ justifyContent: 'space-between' }}>
                  <span className="source-badge">
                    {site.site_type} · {site.template_repo || site.engine_preference}
                  </span>
                  <span className={`status-pill status-${site.status}`}>{site.status}</span>
                </div>

                <div>
                  <h2 style={{ marginBottom: 4 }}>{site.name}</h2>
                  <p className="muted-text" style={{ margin: 0 }}>
                    Slug: <code>{site.slug}</code> · Proveedor: {site.deploy_provider}
                  </p>
                </div>

                {site.live_url ? (
                  <a href={site.live_url} target="_blank" rel="noreferrer" style={{ fontSize: '0.86rem' }}>
                    {site.live_url}
                  </a>
                ) : (
                  <span className="muted-text" style={{ fontSize: '0.84rem' }}>Sin live_url publicada aun</span>
                )}

                <div className="kpi-row" style={{ marginTop: 4 }}>
                  <div className="kpi-box">
                    <span className="kpi-label">Beacon Vistas</span>
                    <span className="kpi-val">{beaconViews}</span>
                  </div>
                  <div className="kpi-box">
                    <span className="kpi-label">GA4</span>
                    <span className="kpi-val" style={{ fontSize: '0.95rem' }}>{ga4Status}</span>
                  </div>
                  <div className="kpi-box">
                    <span className="kpi-label">Uptime</span>
                    <span className="kpi-val" style={{ fontSize: '0.95rem' }}>{uptimeStatus}</span>
                  </div>
                </div>

                <div className="header-actions" style={{ marginTop: 'auto', paddingTop: 6 }}>
                  <Link className="btn-primary" to={`/sites/${site.id}/editor`}>
                    {canEdit ? 'Editar' : 'Ver docs'}
                  </Link>
                  <Link className="btn-secondary" to={`/sites/${site.id}/analytics`}>
                    Analitica
                  </Link>
                  <Link className="btn-secondary" to={`/sites/${site.id}/deployments`}>
                    Despliegues
                  </Link>
                  {canEdit && (
                    <button
                      type="button"
                      className="btn-danger"
                      onClick={() => {
                        if (window.confirm(`¿Eliminar el sitio "${site.name}" (${site.slug}) y sus documentos?`)) {
                          void vm.deleteSite(site.id);
                        }
                      }}
                    >
                      Eliminar
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
