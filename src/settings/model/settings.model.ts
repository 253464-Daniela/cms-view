import type { UserRole } from '@auth/model/auth.model';

export interface AuditLogEntry {
  id: string;
  actor_id: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  details: Record<string, unknown> | unknown[] | null;
  created_at: string;
}

export interface AdminUserCreatePayload {
  email: string;
  full_name: string;
  password: string;
  role: UserRole;
}

export interface ApiKeyRecord {
  id: string;
  name: string;
  key_prefix: string;
  scopes: string[];
  last_used_at: string | null;
  revoked_at: string | null;
  created_at: string;
}

export interface ApiKeyCreatedRecord {
  id: string;
  name: string;
  key_prefix: string;
  scopes: string[];
  raw_key: string;
}
