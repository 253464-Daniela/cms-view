import { Link } from 'react-router-dom';
import { useSiteCreateViewModel } from '@sites/viewmodel/useSiteCreateViewModel';
import '@shared/view/admin-pages.css';

interface SiteCreateViewProps {
  onNotify: (msg: string) => void;
}

export function SiteCreateView({ onNotify }: SiteCreateViewProps) {
  const vm = useSiteCreateViewModel(onNotify);

  return (
    <div className="page-container">
      <header className="page-header">
        <div>
          <span className="page-eyebrow">Nuevo sitio</span>
          <h1>Configurar sitio estatico</h1>
          <p>Selecciona plantilla Astro, proveedor de despliegue y metadatos SEO iniciales.</p>
        </div>
        <Link className="btn-secondary" to="/dashboard">
          Volver al Dashboard
        </Link>
      </header>

      {vm.error && <div className="inline-alert error" role="alert">{vm.error}</div>}

      <form className="panel-card form-grid" onSubmit={vm.submit}>
        <div className="field-group">
          <label htmlFor="site-name">Nombre del sitio</label>
          <input
            id="site-name"
            required
            value={vm.name}
            onChange={(e) => vm.handleNameChange(e.target.value)}
            placeholder="Engineering Blog"
          />
        </div>

        <div className="field-group">
          <label htmlFor="site-slug">Slug canonico</label>
          <input
            id="site-slug"
            required
            pattern="[a-z0-9-]+"
            value={vm.slug}
            onChange={(e) => vm.handleSlugChange(e.target.value)}
            placeholder="engineering-blog"
          />
        </div>

        <div className="field-group">
          <label htmlFor="site-type">Tipo de sitio</label>
          <select
            id="site-type"
            value={vm.siteType}
            onChange={(e) => vm.handleSiteTypeChange(e.target.value as 'landing' | 'blog')}
          >
            <option value="blog">Blog editorial (astro-blog)</option>
            <option value="landing">Landing page (astro-landing)</option>
          </select>
        </div>

        <div className="field-group">
          <label htmlFor="template-repo">Plantilla Astro</label>
          <select
            id="template-repo"
            value={vm.templateRepo}
            onChange={(e) => vm.handleTemplateRepoChange(e.target.value)}
          >
            <option value="astro-blog">astro-blog</option>
            <option value="astro-landing">astro-landing</option>
          </select>
        </div>

        <div className="field-group">
          <label htmlFor="deploy-provider">Proveedor de publicacion</label>
          <select
            id="deploy-provider"
            value={vm.deployProvider}
            onChange={(e) =>
              vm.setDeployProvider(e.target.value as 'github_pages' | 'external_webhook')
            }
          >
            <option value="github_pages">GitHub Pages (repository_dispatch)</option>
            <option value="external_webhook">Webhook externo firmado HMAC</option>
          </select>
        </div>

        <div className="field-group">
          <label htmlFor="github-repo">Repositorio GitHub (owner/repo)</label>
          <input
            id="github-repo"
            value={vm.githubRepoFullName}
            onChange={(e) => vm.setGithubRepoFullName(e.target.value)}
            placeholder="mi-org/mi-sitio-astro"
          />
          <small className="muted-text" style={{ fontSize: '0.76rem' }}>
            {vm.githubOwner ? (
              <>Autocompletado desde <strong>Deploy &amp; GitHub</strong> ({vm.githubOwner})</>
            ) : (
              <>Puedes configurar el owner por defecto en <Link to="/integrations/deploy">Deploy &amp; GitHub</Link></>
            )}
          </small>
        </div>

        <div className="field-group">
          <label htmlFor="github-branch">Rama</label>
          <input
            id="github-branch"
            value={vm.githubBranch}
            onChange={(e) => vm.setGithubBranch(e.target.value)}
            placeholder="main"
          />
        </div>

        <div className="field-group">
          <label htmlFor="live-url">URL publica esperada</label>
          <input
            id="live-url"
            type="url"
            value={vm.liveUrl}
            onChange={(e) => vm.setLiveUrl(e.target.value)}
            placeholder="https://usuario.github.io/mi-sitio"
          />
        </div>

        <div className="field-group">
          <label htmlFor="metrics-slug">Slug en metrics-navigation</label>
          <input
            id="metrics-slug"
            value={vm.metricsSiteSlug}
            onChange={(e) => vm.setMetricsSiteSlug(e.target.value)}
            placeholder="engineering-blog"
          />
        </div>

        <div className="field-group">
          <label htmlFor="site-seo-title">SEO Title por defecto</label>
          <input
            id="site-seo-title"
            value={vm.seoTitle}
            onChange={(e) => vm.setSeoTitle(e.target.value)}
            placeholder="Titulo SEO del sitio"
          />
        </div>

        <div className="field-group field-full">
          <label htmlFor="site-seo-desc">SEO Description</label>
          <textarea
            id="site-seo-desc"
            rows={3}
            value={vm.seoDesc}
            onChange={(e) => vm.setSeoDesc(e.target.value)}
            placeholder="Descripcion meta para buscadores y Open Graph"
          />
        </div>

        <div className="form-actions field-full">
          <button type="submit" className="btn-primary" disabled={vm.submitting}>
            {vm.submitting ? 'Creando sitio...' : 'Crear sitio y abrir editor'}
          </button>
        </div>
      </form>
    </div>
  );
}
