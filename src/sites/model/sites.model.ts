export type SiteType = 'landing' | 'blog';
export type EnginePreference = 'astro' | 'hugo' | 'quarto';
export type DeployProvider = 'github_pages' | 'external_webhook' | 'webhook' | 'cloudflare' | 'netlify';
export type SiteStatus = 'draft' | 'building' | 'live' | 'error';

export interface SiteRecord {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  site_type: SiteType | string;
  engine_preference: EnginePreference | string;
  template_repo: string | null;
  github_repo_full_name: string | null;
  github_branch: string;
  live_url: string | null;
  deploy_provider: DeployProvider | string;
  deploy_target_id: string | null;
  status: SiteStatus | string;
  metrics_site_slug: string | null;
  ga4_measurement_id: string | null;
  ga4_property_id: string | null;
  gsc_site_url: string | null;
  theme_config: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export interface SiteCreatePayload {
  name: string;
  slug: string;
  site_type: SiteType;
  engine_preference?: EnginePreference;
  template_repo?: string | null;
  github_repo_full_name?: string | null;
  github_branch?: string;
  live_url?: string | null;
  deploy_provider: DeployProvider;
  metrics_site_slug?: string | null;
  theme_config?: Record<string, unknown> | null;
}

export interface SiteUpdatePayload {
  name?: string;
  slug?: string;
  site_type?: SiteType;
  template_repo?: string | null;
  github_repo_full_name?: string | null;
  github_branch?: string;
  live_url?: string | null;
  deploy_provider?: DeployProvider;
  metrics_site_slug?: string | null;
  theme_config?: Record<string, unknown> | null;
}
