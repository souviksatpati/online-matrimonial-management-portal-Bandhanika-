import axios from 'axios';

export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

let csrfToken: string | null = null;
let csrfFetchPromise: Promise<string> | null = null;

export async function fetchCsrfToken(): Promise<string> {
  if (csrfFetchPromise) return csrfFetchPromise;
  csrfFetchPromise = axios
    .get('/api/auth/csrf-token', { withCredentials: true, timeout: 10000 })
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

// Request interceptor — attach CSRF token to all state-modifying requests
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
  return config;
});

// Response interceptor — refresh CSRF token on 403 CSRF_ERROR & retry transient GETs up to 2x
api.interceptors.response.use(
  (response) => response,
  async (error) => {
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

    if (method === 'GET' && isTransient && error.config && retryCount < 2) {
      error.config._retryCount = retryCount + 1;
      await new Promise((r) => setTimeout(r, 800 * (retryCount + 1)));
      return api.request(error.config);
    }

    return Promise.reject(error);
  }
);
