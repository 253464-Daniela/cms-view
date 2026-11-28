export type IntegrationProvider = 'github' | 'webhook' | 'google' | 'cloudflare' | 'netlify';

export interface IntegrationRecord {
  id: string;
  user_id: string;
  provider: IntegrationProvider | string;
  has_access_token: boolean;
  has_refresh_token: boolean;
  token_expires_at: string | null;
  scopes: string[] | null;
  metadata: Record<string, unknown> | null;
  updated_at: string;
}

export interface IntegrationCreatePayload {
  provider: IntegrationProvider;
  access_token?: string | null;
  webhook_secret?: string | null;
  metadata?: Record<string, unknown> | null;
}

export interface GoogleAuthorizeResponse {
  authorization_url: string;
  state: string;
}

export interface GoogleSiteBindingPayload {
  ga4_measurement_id?: string | null;
  ga4_property_id?: string | null;
  gsc_site_url?: string | null;
}
