import { createHttpApi } from './http';
import { createLocalApi } from './local';

/**
 * Use the CareTeam server when one answers /api/health on this origin (or VITE_API_URL);
 * otherwise run the in-browser backend so the static build still works. "?mode=local" forces it.
 */
export async function createApi() {
  const params = new URLSearchParams(window.location.search);
  if (params.get('mode') === 'local') return createLocalApi();
  const base = import.meta.env?.VITE_API_URL ?? '';
  try {
    const res = await fetch(`${base}/api/health`, { signal: AbortSignal.timeout(2500) });
    if (res.ok && (res.headers.get('content-type') ?? '').includes('json') && (await res.json()).ok) return createHttpApi(base);
  } catch { /* no server reachable */ }
  return createLocalApi();
}
