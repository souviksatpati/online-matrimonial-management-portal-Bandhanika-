import axios from 'axios';

export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

let csrfToken: string | null = null;
let csrfFetchPromise: Promise<string> | null = null;

// Track slow requests (>2s) to show "Waking up Bandhanika, one moment..."
let activeSlowTimers = 0;
function emitWakingUp(active: boolean) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('bandhanika:waking-up', { detail: active }));
  }
}

export async function fetchCsrfToken(): Promise<string> {
  if (csrfFetchPromise) return csrfFetchPromise;
  csrfFetchPromise = axios
    .get('/api/auth/csrf-token', { withCredentials: true, timeout: 15000 })
    .then((res) => {
      csrfToken = res.data.csrfToken as string;
      csrfFetchPromise = null;
      return csrfToken;
    })
    .catch(() => {
      csrfFetchPromise = null;
      return '';
    });
  return csrfFetchPromise;
}

// Request interceptor — attach CSRF token and start slow-request timer
api.interceptors.request.use(async (config) => {
  const method = config.method?.toUpperCase();
  if (method && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    if (!csrfToken) {
      await fetchCsrfToken();
    }
    if (csrfToken) {
      config.headers['x-csrf-token'] = csrfToken;
    }
  }

  if (typeof window !== 'undefined') {
    const cfg = config as typeof config & { _wakeTimer?: number; _wakeTriggered?: boolean };
    cfg._wakeTimer = window.setTimeout(() => {
      cfg._wakeTriggered = true;
      activeSlowTimers += 1;
      emitWakingUp(true);
    }, 2000);
  }

  return config;
});

function clearWakeTimer(config?: unknown) {
  if (typeof window === 'undefined' || !config) return;
  const cfg = config as { _wakeTimer?: number; _wakeTriggered?: boolean };
  if (cfg._wakeTimer) {
    window.clearTimeout(cfg._wakeTimer);
    cfg._wakeTimer = undefined;
  }
  if (cfg._wakeTriggered) {
    cfg._wakeTriggered = false;
    activeSlowTimers = Math.max(0, activeSlowTimers - 1);
    if (activeSlowTimers === 0) {
      emitWakingUp(false);
    }
  }
}

// Response interceptor — refresh CSRF token on 403 CSRF_ERROR & retry cold-start GETs up to 3x
api.interceptors.response.use(
  (response) => {
    clearWakeTimer(response.config);
    return response;
  },
  async (error) => {
    clearWakeTimer(error.config);

    const isCsrfError =
      error.response?.status === 403 &&
      error.response?.data?.error?.code === 'CSRF_ERROR';

    if (isCsrfError && error.config && !error.config._csrfRetried) {
      error.config._csrfRetried = true;
      csrfToken = null;
      await fetchCsrfToken();
      if (csrfToken) {
        error.config.headers['x-csrf-token'] = csrfToken;
      }
      return api.request(error.config);
    }

    const method = error.config?.method?.toUpperCase();
    const status = error.response?.status;
    const isTransient = !error.response || status === 502 || status === 503 || status === 504 || error.code === 'ECONNABORTED';
    const retryCount = (error.config?._retryCount as number | undefined) ?? 0;

    if (method === 'GET' && isTransient && error.config && retryCount < 3) {
      error.config._retryCount = retryCount + 1;
      const delay = 800 * (retryCount + 1);
      await new Promise((r) => setTimeout(r, delay));
      return api.request(error.config);
    }

    return Promise.reject(error);
  }
);
