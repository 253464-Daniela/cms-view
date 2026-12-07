import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ApiError } from '@core/service/api-client.service';
import { IntegrationsService } from '@integrations/service/integrations.service';
import type { DeployProvider, SiteType } from '@sites/model/sites.model';
import { SitesService } from '@sites/service/sites.service';

function slugifySiteName(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function useSiteCreateViewModel(onNotify: (msg: string) => void) {
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [siteType, setSiteType] = useState<SiteType>('blog');
  const [templateRepo, setTemplateRepo] = useState('astro-blog');
  const [deployProvider, setDeployProvider] = useState<DeployProvider>('github_pages');
  const [githubOwner, setGithubOwner] = useState('');
  const [githubRepoFullName, setGithubRepoFullName] = useState('');
  const [githubRepoTouched, setGithubRepoTouched] = useState(false);
  const [githubBranch, setGithubBranch] = useState('main');
  const [liveUrl, setLiveUrl] = useState('');
  const [liveUrlTouched, setLiveUrlTouched] = useState(false);
  const [metricsSiteSlug, setMetricsSiteSlug] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDesc, setSeoDesc] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    IntegrationsService.listIntegrations('github')
      .then((items) => {
        if (!active) return;
        const withOwner = items.find(
          (item) => item.metadata && typeof item.metadata.owner === 'string' && item.metadata.owner.trim(),
        );
        const owner = withOwner?.metadata?.owner ? String(withOwner.metadata.owner).trim() : '';
        if (owner) {
          setGithubOwner(owner);
        }
      })
      .catch(() => {
        // Non-admin users or unconfigured integrations skip silently
      });
    return () => {
      active = false;
    };
  }, []);

  const syncDerivedFromSlug = (nextSlug: string) => {
    if (!githubRepoTouched && githubOwner) {
      setGithubRepoFullName(nextSlug ? `${githubOwner}/${nextSlug}` : '');
    }
    if (!liveUrlTouched && githubOwner) {
      setLiveUrl(nextSlug ? `https://${githubOwner.toLowerCase()}.github.io/${nextSlug}` : '');
    }
  };

  const handleNameChange = (value: string) => {
    setName(value);
    if (!slugTouched) {
      const nextSlug = slugifySiteName(value);
      setSlug(nextSlug);
      setMetricsSiteSlug(nextSlug);
      syncDerivedFromSlug(nextSlug);
    }
  };

  const handleSlugChange = (value: string) => {
    setSlugTouched(true);
    const cleaned = slugifySiteName(value);
    setSlug(cleaned);
    if (!metricsSiteSlug) {
      setMetricsSiteSlug(cleaned);
    }
    syncDerivedFromSlug(cleaned);
  };

  const handleGithubRepoChange = (value: string) => {
    setGithubRepoTouched(true);
    setGithubRepoFullName(value);
  };

  const handleLiveUrlChange = (value: string) => {
    setLiveUrlTouched(true);
    setLiveUrl(value);
  };

  const handleSiteTypeChange = (nextType: SiteType) => {
    setSiteType(nextType);
    setTemplateRepo(nextType === 'landing' ? 'astro-landing' : 'astro-blog');
  };

  const handleTemplateRepoChange = (nextRepo: string) => {
    setTemplateRepo(nextRepo);
    setSiteType(nextRepo.toLowerCase().includes('landing') ? 'landing' : 'blog');
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const created = await SitesService.createSite({
        name: name.trim(),
        slug: slug.trim(),
        site_type: siteType,
        engine_preference: 'astro',
        template_repo: templateRepo.trim() || (siteType === 'landing' ? 'template-astro-landing' : 'template-astro-blog'),
        deploy_provider: deployProvider,
        github_repo_full_name: githubRepoFullName.trim() || null,
        github_branch: githubBranch.trim() || 'main',
        live_url: liveUrl.trim() || null,
        metrics_site_slug: metricsSiteSlug.trim() || slug.trim(),
        theme_config: {
          seoTitle: seoTitle.trim() || name.trim(),
          seoDesc: seoDesc.trim(),
        },
      });
      onNotify(`Sitio "${created.name}" creado.`);
      navigate(`/sites/${created.id}/editor`);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.detail);
      } else {
        setError('Error al crear el sitio.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return {
    name,
    slug,
    siteType,
    templateRepo,
    deployProvider,
    githubOwner,
    githubRepoFullName,
    githubBranch,
    liveUrl,
    metricsSiteSlug,
    seoTitle,
    seoDesc,
    submitting,
    error,
    handleNameChange,
    handleSlugChange,
    handleSiteTypeChange,
    handleTemplateRepoChange,
    setTemplateRepo,
    setDeployProvider,
    setGithubRepoFullName: handleGithubRepoChange,
    setGithubBranch,
    setLiveUrl: handleLiveUrlChange,
    setMetricsSiteSlug,
    setSeoTitle,
    setSeoDesc,
    submit,
  };
}
