import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthContext, type AuthContextValue } from '@auth/viewmodel/useAuth';
import { AnalyticsView } from '@analytics/view/AnalyticsView';

const viewerCtx: AuthContextValue = {
  user: {
    id: 'u1',
    email: 'admin@test.local',
    full_name: 'Admin User',
    role: 'admin',
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
  },
  role: 'admin',
  isAuthenticated: true,
  isBootstrapping: false,
  canEdit: true,
  isAdmin: true,
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  refreshMe: vi.fn(),
  clearSession: vi.fn(),
};

describe('AnalyticsView BR-01/BR-02 Source Separation', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders separate cards per provider and shows degraded GA4/GSC state without crashing', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/api/v1/sites/site-1')) {
        return new Response(
          JSON.stringify({
            id: 'site-1',
            owner_id: 'u1',
            name: 'Engineering Blog',
            slug: 'eng-blog',
            site_type: 'blog',
            engine_preference: 'astro',
            template_repo: 'astro-blog',
            github_repo_full_name: null,
            github_branch: 'main',
            live_url: 'https://acme.github.io/eng-blog/',
            deploy_provider: 'github_pages',
            deploy_target_id: null,
            status: 'live',
            metrics_site_slug: 'eng-blog',
            ga4_measurement_id: null,
            ga4_property_id: null,
            gsc_site_url: null,
            theme_config: null,
            created_at: '2026-01-01T00:00:00Z',
            updated_at: '2026-01-01T00:00:00Z',
          }),
          { status: 200 },
        );
      }
      if (url.includes('/api/v1/sites/site-1/analytics')) {
        return new Response(
          JSON.stringify({
            site_id: 'site-1',
            site_slug: 'eng-blog',
            date_from: null,
            date_to: null,
            beacon: {
              source: 'beacon',
              status: 'ok',
              views_total: 120,
              unique_visitors: 85,
              sessions_total: 92,
              avg_dwell_time_sec: 64,
              top_pages: [{ path: '/posts/hola', views: 70 }],
            },
            ga4: {
              source: 'ga4',
              status: 'not_connected',
              detail: 'Google OAuth integration is not connected',
            },
            gsc: {
              source: 'gsc',
              status: 'not_configured',
              detail: 'Site has no gsc_site_url bound',
            },
            uptime: {
              source: 'uptime',
              status: 'ok',
              status_code: 200,
              latency_ms: 42,
            },
          }),
          { status: 200 },
        );
      }
      return new Response('{}', { status: 404 });
    });

    render(
      <AuthContext.Provider value={viewerCtx}>
        <MemoryRouter initialEntries={['/sites/site-1/analytics']}>
          <Routes>
            <Route path="/sites/:id/analytics" element={<AnalyticsView />} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('analytics-card-beacon')).toBeInTheDocument();
    });

    expect(screen.getByText('Fuente: Beacon First-Party')).toBeInTheDocument();
    expect(screen.getByText('Fuente: Google Analytics 4')).toBeInTheDocument();
    expect(screen.getByText('Fuente: Google Search Console')).toBeInTheDocument();
    expect(screen.getByText('Fuente: HTTP Uptime Probe')).toBeInTheDocument();

    expect(screen.getByTestId('analytics-card-beacon')).toHaveTextContent('120');
    expect(screen.getByTestId('ga4-degraded-state')).toHaveTextContent('not_connected');
    expect(screen.getByTestId('gsc-degraded-state')).toHaveTextContent('not_configured');
  });
});
