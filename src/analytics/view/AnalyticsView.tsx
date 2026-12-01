import { Link, useParams } from 'react-router-dom';
import { useAuth } from '@auth/viewmodel/useAuth';
import { isSourceDegraded } from '@analytics/model/analytics.model';
import { useAnalyticsViewModel } from '@analytics/viewmodel/useAnalyticsViewModel';
import '@shared/view/admin-pages.css';

export function AnalyticsView() {
  const { id = '' } = useParams();
  const { isAdmin } = useAuth();
  const vm = useAnalyticsViewModel(id);

  const beacon = vm.analytics?.beacon;
  const ga4 = vm.analytics?.ga4;
  const gsc = vm.analytics?.gsc;
  const uptime = vm.analytics?.uptime;

  return (
    <div className="page-container">
      <header className="page-header">
        <div>
          <span className="page-eyebrow">Analitica multi-fuente (BR-01 · BR-02)</span>
          <h1>{vm.site ? vm.site.name : 'Analitica del sitio'}</h1>
          <p>
            Cada proveedor conserva su procedencia exacta y nunca se suman metricas entre fuentes distintas.
          </p>
        </div>
        <div className="header-actions">
          <Link className="btn-secondary" to={`/sites/${id}/editor`}>
            Editor
          </Link>
          <Link className="btn-secondary" to={`/sites/${id}/deployments`}>
            Despliegues
          </Link>
        </div>
      </header>

      <section className="panel-card filter-bar-grid">
        <div className="field-group">
          <label htmlFor="analytics-from">Desde</label>
          <input
            id="analytics-from"
            type="date"
            value={vm.dateFrom}
            onChange={(e) => vm.setDateFrom(e.target.value)}
          />
        </div>
        <div className="field-group">
          <label htmlFor="analytics-to">Hasta</label>
          <input
            id="analytics-to"
            type="date"
            value={vm.dateTo}
            onChange={(e) => vm.setDateTo(e.target.value)}
          />
        </div>
        <div className="form-actions" style={{ alignSelf: 'end' }}>
          <button type="button" className="btn-primary" onClick={() => void vm.reload()}>
            Aplicar rango
          </button>
        </div>
      </section>

      {vm.error && <div className="inline-alert error" role="alert">{vm.error}</div>}

      {vm.loading ? (
        <div className="panel-card"><p className="muted-text">Consultando fuentes de telemetria...</p></div>
      ) : vm.analytics && (
        <div className="cards-grid">
          <article className="panel-card" data-testid="analytics-card-beacon">
            <div className="header-actions" style={{ justifyContent: 'space-between' }}>
              <span className="source-badge">Fuente: Beacon First-Party</span>
              <span className={`status-pill status-${beacon?.status === 'error' ? 'error' : 'ok'}`}>
                {beacon?.status ?? 'ok'}
              </span>
            </div>
            <h2 style={{ marginTop: 10 }}>Telemetria Propia (Beacon)</h2>
            {beacon?.status === 'error' ? (
              <div className="inline-alert warning">{beacon.detail || 'Servicio de metricas no disponible.'}</div>
            ) : (
              <>
                <div className="kpi-row">
                  <div className="kpi-box">
                    <span className="kpi-label">Vistas Beacon</span>
                    <span className="kpi-val">{beacon?.views_total ?? 0}</span>
                  </div>
                  <div className="kpi-box">
                    <span className="kpi-label">Visitantes unicos</span>
                    <span className="kpi-val">{beacon?.unique_visitors ?? 0}</span>
                  </div>
                  <div className="kpi-box">
                    <span className="kpi-label">Sesiones</span>
                    <span className="kpi-val">{beacon?.sessions_total ?? 0}</span>
                  </div>
                  <div className="kpi-box">
                    <span className="kpi-label">Permanencia media</span>
                    <span className="kpi-val">{beacon?.avg_dwell_time_sec ?? 0}s</span>
                  </div>
                </div>
                {beacon?.top_pages && beacon.top_pages.length > 0 && (
                  <div className="table-scroll" style={{ marginTop: 14 }}>
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Ruta</th>
                          <th>Vistas</th>
                        </tr>
                      </thead>
                      <tbody>
                        {beacon.top_pages.map((p) => (
                          <tr key={p.path}>
                            <td><code>{p.path}</code></td>
                            <td>{p.views}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </article>

          <article className="panel-card" data-testid="analytics-card-ga4">
            <div className="header-actions" style={{ justifyContent: 'space-between' }}>
              <span className="source-badge">Fuente: Google Analytics 4</span>
              <span className={`status-pill status-${isSourceDegraded(ga4?.status) ? 'degraded' : 'ok'}`}>
                {ga4?.status ?? 'not_configured'}
              </span>
            </div>
            <h2 style={{ marginTop: 10 }}>Google Analytics 4 (GA4)</h2>
            {ga4?.status === 'ok' ? (
              <div className="kpi-row">
                <div className="kpi-box">
                  <span className="kpi-label">Sesiones GA4</span>
                  <span className="kpi-val">{ga4.sessions ?? 0}</span>
                </div>
                <div className="kpi-box">
                  <span className="kpi-label">Usuarios activos</span>
                  <span className="kpi-val">{ga4.active_users ?? 0}</span>
                </div>
                <div className="kpi-box">
                  <span className="kpi-label">Vistas pantalla</span>
                  <span className="kpi-val">{ga4.screen_page_views ?? 0}</span>
                </div>
                <div className="kpi-box">
                  <span className="kpi-label">Tiempo real</span>
                  <span className="kpi-val">{ga4.realtime_active_users ?? 0}</span>
                </div>
              </div>
            ) : (
              <div className="inline-alert warning" data-testid="ga4-degraded-state">
                <p style={{ margin: 0 }}>
                  GA4 en estado <strong>{ga4?.status ?? 'not_configured'}</strong>:{' '}
                  {ga4?.detail || 'No hay propiedad GA4 o sesion OAuth vinculada.'}
                </p>
                {isAdmin && (
                  <p style={{ margin: '8px 0 0' }}>
                    <Link to="/integrations/google">Configurar integracion Google</Link>
                  </p>
                )}
              </div>
            )}
          </article>

          <article className="panel-card" data-testid="analytics-card-gsc">
            <div className="header-actions" style={{ justifyContent: 'space-between' }}>
              <span className="source-badge">Fuente: Google Search Console</span>
              <span className={`status-pill status-${isSourceDegraded(gsc?.status) ? 'degraded' : 'ok'}`}>
                {gsc?.status ?? 'not_configured'}
              </span>
            </div>
            <h2 style={{ marginTop: 10 }}>Search Console (SEO Organico)</h2>
            {gsc?.status === 'ok' ? (
              <>
                <div className="kpi-row">
                  <div className="kpi-box">
                    <span className="kpi-label">Clics</span>
                    <span className="kpi-val">{gsc.clicks ?? 0}</span>
                  </div>
                  <div className="kpi-box">
                    <span className="kpi-label">Impresiones</span>
                    <span className="kpi-val">{gsc.impressions ?? 0}</span>
                  </div>
                  <div className="kpi-box">
                    <span className="kpi-label">CTR medio</span>
                    <span className="kpi-val">{((gsc.ctr ?? 0) * 100).toFixed(1)}%</span>
                  </div>
                  <div className="kpi-box">
                    <span className="kpi-label">Posicion media</span>
                    <span className="kpi-val">{gsc.position ?? 0}</span>
                  </div>
                </div>
                {gsc.top_queries && gsc.top_queries.length > 0 && (
                  <div className="table-scroll" style={{ marginTop: 14 }}>
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Consulta</th>
                          <th>Clics</th>
                          <th>Impresiones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {gsc.top_queries.map((row) => (
                          <tr key={row.query}>
                            <td>{row.query}</td>
                            <td>{row.clicks}</td>
                            <td>{row.impressions}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            ) : (
              <div className="inline-alert warning" data-testid="gsc-degraded-state">
                <p style={{ margin: 0 }}>
                  Search Console en estado <strong>{gsc?.status ?? 'not_configured'}</strong>:{' '}
                  {gsc?.detail || 'No hay URL de Search Console o sesion OAuth vinculada.'}
                </p>
              </div>
            )}
          </article>

          <article className="panel-card" data-testid="analytics-card-uptime">
            <div className="header-actions" style={{ justifyContent: 'space-between' }}>
              <span className="source-badge">Fuente: HTTP Uptime Probe</span>
              <span className={`status-pill status-${uptime?.status === 'ok' ? 'ok' : isSourceDegraded(uptime?.status) ? 'degraded' : 'pending'}`}>
                {uptime?.status ?? 'not_configured'}
              </span>
            </div>
            <h2 style={{ marginTop: 10 }}>Disponibilidad del sitio</h2>
            {uptime?.status === 'ok' || uptime?.status === 'down' ? (
              <div className="kpi-row">
                <div className="kpi-box">
                  <span className="kpi-label">Codigo HTTP</span>
                  <span className="kpi-val">{uptime.status_code ?? '—'}</span>
                </div>
                <div className="kpi-box">
                  <span className="kpi-label">Latencia</span>
                  <span className="kpi-val">{uptime.latency_ms ?? 0} ms</span>
                </div>
              </div>
            ) : (
              <div className="inline-alert warning">
                {uptime?.detail || 'Configura live_url en el sitio para habilitar monitoreo.'}
              </div>
            )}
          </article>
        </div>
      )}
    </div>
  );
}
