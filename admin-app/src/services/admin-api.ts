import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from '@/services/api';

/** Every admin list endpoint paginates the same way (#214). */
export type Paginated<T> = {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type AdminQuery = {
  page?: number;
  limit?: number;
};

/** Serializes the query into `?a=1&b=2` for GET list calls. */
export function toQueryString(query: AdminQuery & Record<string, string | number | undefined>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '' && value !== null) params.set(key, String(value));
  }
  const text = params.toString();
  return text ? `?${text}` : '';
}

export async function adminGet<T>(path: string): Promise<T> {
  return apiGet<T>(path, true);
}

export async function adminPost<T>(path: string, body: unknown): Promise<T> {
  return apiPost<T>(path, body, true);
}

export async function adminPatch<T>(path: string, body: unknown): Promise<T> {
  return apiPatch<T>(path, body, true);
}

/** Faz 5.1: replaces a resource wholesale (e.g. a restaurant's zone assignments). */
export async function adminPut<T>(path: string, body: unknown): Promise<T> {
  return apiPut<T>(path, body, true);
}

export async function adminDelete<T = void>(path: string, body?: unknown): Promise<T> {
  // Faz 5.1: staff DELETEs carry an audit reason in the body (ADR 002).
  return apiDelete<T>(path, true, body);
}
