import { Link, useParams } from 'react-router-dom';
import { useAuth } from '@auth/viewmodel/useAuth';
import { extractDeploymentLogsUrl } from '@deployments/model/deployments.model';
import { useDeploymentsViewModel } from '@deployments/viewmodel/useDeploymentsViewModel';
import '@shared/view/admin-pages.css';

interface DeploymentsViewProps {
  onNotify: (msg: string) => void;
}

export function DeploymentsView({ onNotify }: DeploymentsViewProps) {
  const { id = '' } = useParams();
  const { canEdit } = useAuth();
  const vm = useDeploymentsViewModel(id, onNotify);

  return (
    <div className="page-container">
      <header className="page-header">
        <div>
          <span className="page-eyebrow">Historial de despliegues</span>
          <h1>{vm.site ? vm.site.name : 'Despliegues del sitio'}</h1>
          <p>
            Proveedor: <strong>{vm.site?.deploy_provider ?? '—'}</strong> · Estado actual:{' '}
            <span className={`status-pill status-${vm.site?.status ?? 'draft'}`}>
              {vm.site?.status ?? '—'}
            </span>
          </p>
        </div>
        <div className="header-actions">
          <Link className="btn-secondary" to={`/sites/${id}/editor`}>
            Ir al Editor
          </Link>
          <Link className="btn-secondary" to={`/sites/${id}/analytics`}>
            Analitica
          </Link>
          <button type="button" className="btn-secondary" onClick={() => void vm.reload()}>
            Actualizar
          </button>
          {canEdit && (
            <button
              type="button"
              className="btn-primary"
              disabled={vm.publishing}
              onClick={() => void vm.publishNow()}
            >
              {vm.publishing ? 'Publicando...' : 'Publicar sitio'}
            </button>
          )}
        </div>
      </header>

      {vm.error && <div className="inline-alert error" role="alert">{vm.error}</div>}

      <div className="panel-card">
        {vm.loading ? (
          <p className="muted-text">Cargando despliegues...</p>
        ) : vm.deployments.length === 0 ? (
          <p className="muted-text">No hay despliegues registrados todavia para este sitio.</p>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Estado</th>
                  <th>Proveedor</th>
                  <th>Commit SHA</th>
                  <th>Deploy URL</th>
                  <th>Logs / Resumen</th>
                  <th>Creado</th>
                </tr>
              </thead>
              <tbody>
                {vm.deployments.map((dep) => {
                  const logsUrl = extractDeploymentLogsUrl(dep);
                  return (
                    <tr key={dep.id}>
                      <td>
                        <span className={`status-pill status-${dep.status}`}>{dep.status}</span>
                      </td>
                      <td>{dep.provider}</td>
                      <td>
                        <code>{dep.commit_sha ? dep.commit_sha.slice(0, 10) : '—'}</code>
                      </td>
                      <td>
                        {dep.deploy_url ? (
                          <a href={dep.deploy_url} target="_blank" rel="noreferrer">
                            Abrir sitio
                          </a>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        {logsUrl ? (
                          <a href={logsUrl} target="_blank" rel="noreferrer">
                            Ver logs
                          </a>
                        ) : (
                          dep.log_summary || '—'
                        )}
                      </td>
                      <td>{new Date(dep.created_at).toLocaleString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
