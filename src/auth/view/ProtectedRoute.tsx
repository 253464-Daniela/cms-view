import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import type { UserRole } from '@auth/model/auth.model';
import { useAuth } from '@auth/viewmodel/useAuth';
import '@auth/view/auth.css';

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: UserRole[];
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, isAuthenticated, isBootstrapping } = useAuth();
  const location = useLocation();

  if (isBootstrapping) {
    return (
      <div className="auth-shell">
        <div className="route-guard-box">
          <h2>Verificando sesion...</h2>
          <p>Validando credenciales con cms-core-api.</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="route-guard-box" role="alert">
        <h2>Acceso restringido (403)</h2>
        <p>
          Tu rol actual (<strong>{user.role}</strong>) no tiene permiso para ver esta seccion.
        </p>
        <Link to="/dashboard">Volver al Dashboard</Link>
      </div>
    );
  }

  return <>{children}</>;
}
