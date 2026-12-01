import { Navigate, Outlet, Route, Routes, useNavigate } from 'react-router-dom';
import { AuthProvider } from '@auth/viewmodel/AuthProvider';
import { LoginView } from '@auth/view/LoginView';
import { ProtectedRoute } from '@auth/view/ProtectedRoute';
import { RegisterView } from '@auth/view/RegisterView';
import { AnalyticsView } from '@analytics/view/AnalyticsView';
import { AppShell } from '@core/view/AppShell';
import { useCoreViewModel } from '@core/viewmodel/useCoreViewModel';
import { DashboardView } from '@dashboard/view/DashboardView';
import { DeploymentsView } from '@deployments/view/DeploymentsView';
import { EditorView } from '@editor/view/EditorView';
import { DeployIntegrationsView } from '@integrations/view/DeployIntegrationsView';
import { GoogleIntegrationView } from '@integrations/view/GoogleIntegrationView';
import { ApiKeysSettingsView } from '@settings/view/ApiKeysSettingsView';
import { SecuritySettingsView } from '@settings/view/SecuritySettingsView';
import { SiteCreateView } from '@sites/view/SiteCreateView';
import { TemplatesView } from '@templates/view/TemplatesView';

function ProtectedAppLayout({
  theme,
  navCollapsed,
  toasts,
  onToggleNavCollapsed,
  onToggleTheme,
}: {
  theme: 'light' | 'dark';
  navCollapsed: boolean;
  toasts: { id: string; text: string }[];
  onToggleNavCollapsed: () => void;
  onToggleTheme: () => void;
}) {
  return (
    <ProtectedRoute>
      <AppShell
        theme={theme}
        navCollapsed={navCollapsed}
        toasts={toasts}
        onToggleNavCollapsed={onToggleNavCollapsed}
        onToggleTheme={onToggleTheme}
      >
        <Outlet />
      </AppShell>
    </ProtectedRoute>
  );
}

export function AppRoutes() {
  const navigate = useNavigate();
  const core = useCoreViewModel();

  return (
    <AuthProvider onNotifyForbidden={core.notify}>
      <Routes>
        <Route path="/login" element={<LoginView />} />
        <Route path="/register" element={<RegisterView />} />

        <Route
          element={
            <ProtectedAppLayout
              theme={core.theme}
              navCollapsed={core.navCollapsed}
              toasts={core.toasts}
              onToggleNavCollapsed={core.toggleNavCollapsed}
              onToggleTheme={core.toggleTheme}
            />
          }
        >
          <Route path="/dashboard" element={<DashboardView />} />
          <Route
            path="/sites/new"
            element={
              <ProtectedRoute allowedRoles={['admin', 'editor']}>
                <SiteCreateView onNotify={core.notify} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/sites/:id/editor"
            element={<EditorView onToggleTheme={core.toggleTheme} onNotify={core.notify} />}
          />
          <Route
            path="/editor"
            element={<EditorView onToggleTheme={core.toggleTheme} onNotify={core.notify} />}
          />
          <Route path="/sites/:id/analytics" element={<AnalyticsView />} />
          <Route
            path="/sites/:id/deployments"
            element={<DeploymentsView onNotify={core.notify} />}
          />
          <Route
            path="/templates"
            element={
              <ProtectedRoute allowedRoles={['admin', 'editor']}>
                <TemplatesView
                  onOpenEditor={() => navigate('/editor')}
                  onToggleTheme={core.toggleTheme}
                  onNotify={core.notify}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/integrations/deploy"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <DeployIntegrationsView onNotify={core.notify} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/integrations/google"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <GoogleIntegrationView onNotify={core.notify} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/settings/apis"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <ApiKeysSettingsView onNotify={core.notify} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/settings/security"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <SecuritySettingsView onNotify={core.notify} />
              </ProtectedRoute>
            }
          />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}

export default function App() {
  return <AppRoutes />;
}
