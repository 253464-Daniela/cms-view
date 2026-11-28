export interface DeploymentRecord {
  id: string;
  site_id: string;
  document_id: string | null;
  triggered_by: string;
  provider: string;
  ssg_build_id: string | null;
  github_run_id: string | null;
  commit_sha: string | null;
  artifact_sha256: string | null;
  status: 'pending' | 'building' | 'live' | 'error' | string;
  deploy_url: string | null;
  log_summary: string | null;
  created_at: string;
  finished_at: string | null;
}

export interface PublishPayload {
  document_id?: string | null;
  change_summary?: string | null;
  integration_id?: string | null;
}

export function extractDeploymentLogsUrl(deployment: DeploymentRecord): string | null {
  if (!deployment.log_summary) return null;
  const trimmed = deployment.log_summary.trim();
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  return null;
}
