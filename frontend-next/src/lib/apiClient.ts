'use client';

let refreshPromise: Promise<boolean> | null = null;

const NON_REFRESHABLE_AUTH_ENDPOINTS = [
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/refresh',
  '/api/auth/logout',
];

function isPublicAuthMutation(endpoint: string): boolean {
  return NON_REFRESHABLE_AUTH_ENDPOINTS.some((p) => endpoint.includes(p));
}

export async function silentRefreshSession(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = fetch('/api/auth/refresh', {
      method: 'POST',
      credentials: 'include',
    })
      .then((res) => res.ok)
      .catch(() => false)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

/**
 * 100% Pure HttpOnly Cookie API Client.
 * - NEVER reads or stores JWT tokens in localStorage (immune to XSS token theft & stale header overrides).
 * - Automatically sends HttpOnly `asateel_access_token` cookie via `credentials: 'include'`.
 * - On 401 (including `/api/auth/me`), silently rotates session via HttpOnly `asateel_refresh_token` cookie
 *   and seamlessly retries the original request without interrupting the user.
 */
export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {},
  retried = false,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  const res = await fetch(endpoint, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (res.status === 401 && !retried && !isPublicAuthMutation(endpoint)) {
    const ok = await silentRefreshSession();
    if (ok) {
      return apiRequest<T>(endpoint, options, true);
    }
    if (
      typeof window !== 'undefined' &&
      !window.location.pathname.startsWith('/login') &&
      !window.location.pathname.startsWith('/register')
    ) {
      window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
    }
    throw new Error('انتهت صلاحية الجلسة — يرجى تسجيل الدخول');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || data?.message || 'حدث خطأ في الاتصال بالخادم');
  }
  return data as T;
}

export async function logoutSession(): Promise<void> {
  await fetch('/api/auth/logout', {
    method: 'POST',
    credentials: 'include',
  }).catch(() => {});
  if (typeof window !== 'undefined') {
    // Purge any legacy localStorage keys from older builds
    [
      'asateel_auth_token',
      'asateel_tenant_id',
      'asateel_tenant_data',
      'asateel_user_name',
      'asateel_user_email',
      'asateel_role',
      'asateel_operating_mode',
    ].forEach((k) => localStorage.removeItem(k));
    window.location.href = '/login';
  }
}
