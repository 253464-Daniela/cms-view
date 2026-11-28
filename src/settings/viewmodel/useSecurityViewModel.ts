import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ApiError } from '@core/service/api-client.service';
import type { UserPublic, UserRole } from '@auth/model/auth.model';
import type { AuditLogEntry } from '@settings/model/settings.model';
import { SettingsService } from '@settings/service/settings.service';

export function useSecurityViewModel(onNotify: (msg: string) => void) {
  const [users, setUsers] = useState<UserPublic[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [newEmail, setNewEmail] = useState('');
  const [newFullName, setNewFullName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('editor');
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [userRows, logRows] = await Promise.all([
        SettingsService.listUsers(),
        SettingsService.listAuditLogs(60),
      ]);
      setUsers(userRows);
      setAuditLogs(logRows);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'No se pudo cargar seguridad y auditoria.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const createUser = async (event: FormEvent) => {
    event.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const created = await SettingsService.createUser({
        email: newEmail.trim(),
        full_name: newFullName.trim(),
        password: newPassword,
        role: newRole,
      });
      setUsers((prev) => [...prev, created]);
      setNewEmail('');
      setNewFullName('');
      setNewPassword('');
      onNotify(`Usuario ${created.email} creado con rol ${created.role}.`);
      void load();
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'No se pudo crear el usuario.');
    } finally {
      setCreating(false);
    }
  };

  const changeUserRole = async (userId: string, role: UserRole) => {
    try {
      const updated = await SettingsService.updateUserRole(userId, role);
      setUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)));
      onNotify(`Rol actualizado a ${updated.role}.`);
      void load();
    } catch (err) {
      onNotify(err instanceof ApiError ? err.detail : 'Error actualizando rol.');
    }
  };

  return {
    users,
    auditLogs,
    loading,
    error,
    newEmail,
    newFullName,
    newPassword,
    newRole,
    creating,
    setNewEmail,
    setNewFullName,
    setNewPassword,
    setNewRole,
    createUser,
    changeUserRole,
    reload: load,
  };
}
