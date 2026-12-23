import type {
  ApiErrorPayload,
  DomainModuleSpec,
  HealthCheckResponse,
  Phase1ChecklistItem,
  RoleDefinition,
} from '../shared/types.ts';

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
  }
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      Accept: 'application/json',
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  });

  const text = await response.text();
  let parsed: unknown = null;
  if (text.length > 0) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    const errPayload = parsed as ApiErrorPayload | null;
    throw new ApiClientError(
      response.status,
      errPayload?.error?.code ?? 'REQUEST_FAILED',
      errPayload?.error?.message ?? `Request failed with status ${response.status}.`,
    );
  }

  return parsed as T;
}

export const apiClient = {
  getHealth(): Promise<HealthCheckResponse> {
    return requestJson<HealthCheckResponse>('/api/health');
  },
  async getModules(): Promise<DomainModuleSpec[]> {
    const res = await requestJson<{ data: DomainModuleSpec[] }>('/api/v1/architecture/modules');
    return res.data;
  },
  async getRoles(): Promise<RoleDefinition[]> {
    const res = await requestJson<{ data: RoleDefinition[] }>('/api/v1/architecture/roles');
    return res.data;
  },
  async getPhase1Checklist(): Promise<Phase1ChecklistItem[]> {
    const res = await requestJson<{ data: Phase1ChecklistItem[] }>(
      '/api/v1/architecture/phase1-status',
    );
    return res.data;
  },
};
