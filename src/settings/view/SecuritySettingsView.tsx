import { useState } from 'react';
import type { UserRole } from '@auth/model/auth.model';
import { useSecurityViewModel } from '@settings/viewmodel/useSecurityViewModel';
import { IconEye, IconEyeOff } from '@shared/view/SvgIcons';
import '@shared/view/admin-pages.css';

interface SecuritySettingsViewProps {
  onNotify: (msg: string) => void;
}

export function SecuritySettingsView({ onNotify }: SecuritySettingsViewProps) {
  const vm = useSecurityViewModel(onNotify);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="page-container">
      <header className="page-header">
        <div>
          <span className="page-eyebrow">Administracion · RBAC</span>
          <h1>Seguridad, Usuarios y Auditoria</h1>
          <p>Gestiona roles (admin, editor, viewer) y revisa la bitacora de audit_logs.</p>
        </div>
        <button type="button" className="btn-secondary" onClick={() => void vm.reload()}>
          Recargar
        </button>
      </header>

      {vm.error && <div className="inline-alert error" role="alert">{vm.error}</div>}

      <form className="panel-card form-grid" onSubmit={vm.createUser}>
        <h2 className="field-full">Crear usuario</h2>
        <div className="field-group">
          <label htmlFor="sec-name">Nombre completo</label>
          <input
            id="sec-name"
            required
            value={vm.newFullName}
            onChange={(e) => vm.setNewFullName(e.target.value)}
            placeholder="Editor Equipo"
          />
        </div>
        <div className="field-group">
          <label htmlFor="sec-email">Correo</label>
          <input
            id="sec-email"
            type="email"
            required
            value={vm.newEmail}
            onChange={(e) => vm.setNewEmail(e.target.value)}
            placeholder="editor@empresa.com"
          />
        </div>
        <div className="field-group">
          <label htmlFor="sec-password">Contrasena</label>
          <div className="password-input-wrap">
            <input
              id="sec-password"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={8}
              value={vm.newPassword}
              onChange={(e) => vm.setNewPassword(e.target.value)}
            />
            <button
              type="button"
              className="password-toggle-btn"
              aria-label={showPassword ? 'Ocultar contrasena' : 'Ver contrasena'}
              title={showPassword ? 'Ocultar contrasena' : 'Ver contrasena'}
              onClick={() => setShowPassword((prev) => !prev)}
            >
              {showPassword ? <IconEyeOff size={16} /> : <IconEye size={16} />}
            </button>
          </div>
        </div>
        <div className="field-group">
          <label htmlFor="sec-role">Rol</label>
          <select
            id="sec-role"
            value={vm.newRole}
            onChange={(e) => vm.setNewRole(e.target.value as UserRole)}
          >
            <option value="viewer">viewer (solo lectura)</option>
            <option value="editor">editor (contenido y publicacion)</option>
            <option value="admin">admin (acceso total)</option>
          </select>
        </div>
        <div className="form-actions field-full">
          <button type="submit" className="btn-primary" disabled={vm.creating}>
            {vm.creating ? 'Creando...' : 'Crear usuario'}
          </button>
        </div>
      </form>

      <section className="panel-card">
        <h2>Usuarios registrados ({vm.users.length})</h2>
        {vm.loading ? (
          <p className="muted-text">Cargando usuarios...</p>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Correo</th>
                  <th>Rol</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {vm.users.map((user) => (
                  <tr key={user.id}>
                    <td>{user.full_name}</td>
                    <td>{user.email}</td>
                    <td>
                      <select
                        className="table-select"
                        aria-label={`Rol de ${user.email}`}
                        value={user.role}
                        onChange={(e) =>
                          void vm.changeUserRole(user.id, e.target.value as UserRole)
                        }
                      >
                        <option value="viewer">viewer</option>
                        <option value="editor">editor</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td>
                      <span className={`status-pill status-${user.is_active ? 'active' : 'revoked'}`}>
                        {user.is_active ? 'activo' : 'inactivo'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel-card">
        <h2>Bitacora reciente (audit_logs)</h2>
        {vm.loading ? (
          <p className="muted-text">Cargando auditoria...</p>
        ) : vm.auditLogs.length === 0 ? (
          <p className="muted-text">Sin eventos registrados.</p>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Accion</th>
                  <th>Recurso</th>
                  <th>ID Recurso</th>
                  <th>Fecha</th>
                </tr>
              </thead>
              <tbody>
                {vm.auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td><code>{log.action}</code></td>
                    <td>{log.resource_type}</td>
                    <td><code>{log.resource_id ?? '—'}</code></td>
                    <td>{new Date(log.created_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
