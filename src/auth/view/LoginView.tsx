import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ApiError } from '@core/service/api-client.service';
import { useAuth } from '@auth/viewmodel/useAuth';
import '@auth/view/auth.css';

interface LocationState {
  from?: { pathname?: string };
  registeredEmail?: string;
}

export function LoginView() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as LocationState | null) ?? null;

  const [email, setEmail] = useState(state?.registeredEmail ?? '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      const target = state?.from?.pathname || '/dashboard';
      navigate(target, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.detail);
      } else {
        setError('Error inesperado al iniciar sesion.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-brand">
          <div>
            <h1>InkStack CMS</h1>
            <p className="auth-subtitle">Inicia sesion contra cms-core-api</p>
          </div>
        </div>

        {state?.registeredEmail && (
          <div className="auth-success">
            Cuenta creada con rol inicial viewer. Inicia sesion para continuar.
          </div>
        )}

        {error && <div className="auth-error" role="alert">{error}</div>}

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="auth-field">
            <label htmlFor="login-email">Correo electronico</label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@ejemplo.com"
            />
          </div>
          <div className="auth-field">
            <label htmlFor="login-password">Contrasena</label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Tu contrasena"
            />
          </div>
          <button type="submit" className="auth-submit" disabled={submitting}>
            {submitting ? 'Conectando...' : 'Entrar'}
          </button>
        </form>

        <div className="auth-footer">
          <span>No tienes cuenta?</span>
          <Link to="/register">Crear cuenta</Link>
        </div>
      </div>
    </div>
  );
}
