import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import type { ThemeMode, ToastMessage } from '@core/model/app.model';
import { useAuth } from '@auth/viewmodel/useAuth';
import {
  IconArrowLeft,
  IconArrowRight,
  IconChartBar,
  IconFileEdit,
  IconLayers,
  IconPlus,
  IconRocket,
  IconSliders,
  IconThemeContrast,
  IconWrench,
} from '@shared/view/SvgIcons';
import { HoverTooltipOverlay } from '@shared/view/HoverTooltipOverlay';
import { ToastStack } from '@shared/view/ToastStack';
import '@core/view/app-shell.css';

interface AppShellProps {
  theme: ThemeMode;
  navCollapsed: boolean;
  toasts: ToastMessage[];
  onToggleNavCollapsed: () => void;
  onToggleTheme: () => void;
  children: ReactNode;
}

export function AppShell({
  theme,
  navCollapsed,
  toasts,
  onToggleNavCollapsed,
  onToggleTheme,
  children,
}: AppShellProps) {
  const { user, canEdit, isAdmin, logout } = useAuth();

  return (
    <div className={`app-shell ${navCollapsed ? 'nav-collapsed' : ''}`}>
      <aside className="app-nav" aria-label="Navegación principal">
        <div className="app-nav-header">
          <div className="app-nav-brand">
            <span className="app-nav-logo">IS</span>
            {!navCollapsed && (
              <div className="app-nav-brand-text">
                <strong>InkStack</strong>
                <small>{user ? `${user.full_name} (${user.role})` : 'CMS Platform'}</small>
              </div>
            )}
          </div>

          <button
            type="button"
            className="app-nav-collapse-btn"
            data-tooltip={navCollapsed ? 'Expandir barra lateral' : 'Colapsar barra lateral'}
            onClick={onToggleNavCollapsed}
            aria-label={navCollapsed ? 'Expandir navegación' : 'Colapsar navegación'}
          >
            {navCollapsed ? <IconArrowRight size={14} /> : <IconArrowLeft size={14} />}
          </button>
        </div>

        <nav className="app-nav-list">
          <NavLink
            to="/dashboard"
            className={({ isActive }) => `app-nav-item ${isActive ? 'active' : ''}`}
          >
            <IconChartBar size={17} />
            {!navCollapsed && (
              <span className="app-nav-item-text">
                <strong>Dashboard</strong>
                <small>Sitios & analitica</small>
              </span>
            )}
          </NavLink>

          {canEdit && (
            <NavLink
              to="/templates"
              className={({ isActive }) => `app-nav-item ${isActive ? 'active' : ''}`}
            >
              <IconLayers size={17} />
              {!navCollapsed && (
                <span className="app-nav-item-text">
                  <strong>Plantillas</strong>
                  <small>Estetica 3 capas</small>
                </span>
              )}
            </NavLink>
          )}

          <NavLink
            to="/editor"
            className={({ isActive }) => `app-nav-item ${isActive ? 'active' : ''}`}
          >
            <IconFileEdit size={17} />
            {!navCollapsed && (
              <span className="app-nav-item-text">
                <strong>{canEdit ? 'Editor CMS' : 'Vista Previa'}</strong>
                <small>{canEdit ? 'Documentos & SSG' : 'Preview real SSG'}</small>
              </span>
            )}
          </NavLink>

          {canEdit && (
            <NavLink
              to="/sites/new"
              className={({ isActive }) => `app-nav-item ${isActive ? 'active' : ''}`}
            >
              <IconPlus size={17} />
              {!navCollapsed && (
                <span className="app-nav-item-text">
                  <strong>Nuevo Sitio</strong>
                  <small>Wizard Astro</small>
                </span>
              )}
            </NavLink>
          )}

          {isAdmin && (
            <>
              <NavLink
                to="/integrations/deploy"
                className={({ isActive }) => `app-nav-item ${isActive ? 'active' : ''}`}
              >
                <IconRocket size={17} />
                {!navCollapsed && (
                  <span className="app-nav-item-text">
                    <strong>Deploy & GitHub</strong>
                    <small>Tokens y Webhooks</small>
                  </span>
                )}
              </NavLink>

              <NavLink
                to="/integrations/google"
                className={({ isActive }) => `app-nav-item ${isActive ? 'active' : ''}`}
              >
                <IconChartBar size={17} />
                {!navCollapsed && (
                  <span className="app-nav-item-text">
                    <strong>Google OAuth</strong>
                    <small>GA4 & Search Console</small>
                  </span>
                )}
              </NavLink>

              <NavLink
                to="/settings/apis"
                className={({ isActive }) => `app-nav-item ${isActive ? 'active' : ''}`}
              >
                <IconSliders size={17} />
                {!navCollapsed && (
                  <span className="app-nav-item-text">
                    <strong>API Keys</strong>
                    <small>Lectura publica</small>
                  </span>
                )}
              </NavLink>

              <NavLink
                to="/settings/security"
                className={({ isActive }) => `app-nav-item ${isActive ? 'active' : ''}`}
              >
                <IconWrench size={17} />
                {!navCollapsed && (
                  <span className="app-nav-item-text">
                    <strong>Seguridad</strong>
                    <small>Usuarios & Audit Logs</small>
                  </span>
                )}
              </NavLink>
            </>
          )}
        </nav>

        <div className="app-nav-footer" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <button
            type="button"
            className="app-nav-theme-btn"
            onClick={onToggleTheme}
          >
            <IconThemeContrast size={15} />
            {!navCollapsed && (
              <span>{theme === 'dark' ? 'Tema Oscuro' : 'Tema Claro'}</span>
            )}
          </button>
          <button
            type="button"
            className="app-nav-theme-btn"
            onClick={logout}
          >
            <span>{navCollapsed ? 'Salir' : 'Cerrar sesion'}</span>
          </button>
        </div>
      </aside>

      <div className="app-main-stage">{children}</div>

      <HoverTooltipOverlay />
      <ToastStack toasts={toasts} />
    </div>
  );
}
