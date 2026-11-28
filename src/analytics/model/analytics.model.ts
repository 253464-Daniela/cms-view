export interface BeaconTopPage {
  path: string;
  views: number;
}

export interface BeaconDailyPoint {
  date: string;
  views: number;
  sessions: number;
}

export interface BeaconSiteMetrics {
  source: 'beacon' | string;
  status?: string;
  detail?: string;
  site_slug?: string;
  provenance?: Record<string, unknown>;
  views_total?: number;
  sessions_total?: number;
  unique_visitors?: number;
  avg_dwell_time_sec?: number;
  bounce_rate_bp?: number;
  top_pages?: BeaconTopPage[];
  daily_series?: BeaconDailyPoint[];
  agent_traffic?: {
    source?: string;
    total_visits?: number;
    by_category?: Record<string, number>;
  };
}

export interface Ga4SiteMetrics {
  source: 'ga4' | string;
  status?: 'ok' | 'not_configured' | 'not_connected' | 'error' | string;
  detail?: string;
  property_id?: string;
  sessions?: number;
  active_users?: number;
  screen_page_views?: number;
  realtime_active_users?: number;
}

export interface GscQueryRow {
  query: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface GscSiteMetrics {
  source: 'gsc' | string;
  status?: 'ok' | 'not_configured' | 'not_connected' | 'error' | string;
  detail?: string;
  site_url?: string;
  clicks?: number;
  impressions?: number;
  ctr?: number;
  position?: number;
  top_queries?: GscQueryRow[];
}

export interface UptimeMetrics {
  source: 'uptime' | string;
  status?: 'ok' | 'down' | 'not_configured' | 'error' | string;
  detail?: string;
  url?: string;
  status_code?: number | null;
  latency_ms?: number;
}

export interface SiteAnalyticsResponse {
  site_id: string;
  site_slug: string;
  date_from: string | null;
  date_to: string | null;
  beacon: BeaconSiteMetrics;
  ga4: Ga4SiteMetrics;
  gsc: GscSiteMetrics;
  uptime: UptimeMetrics;
}

export interface DocumentMetricsResponse {
  document_id: string;
  site_id: string;
  site_slug: string | null;
  source: string;
  provenance: Record<string, unknown>;
  views_total: number;
  unique_visitors: number;
  sessions_total: number;
  avg_dwell_time_sec: number;
  bounce_rate_bp: number;
}

export function isSourceDegraded(status?: string): boolean {
  return status === 'not_connected' || status === 'not_configured' || status === 'error' || status === 'down';
}
