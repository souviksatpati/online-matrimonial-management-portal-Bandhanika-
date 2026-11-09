import axios from 'axios';

export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

let csrfTokenPromise: Promise<string> | null = null;

export async function fetchCsrfToken(): Promise<string> {
  try {
    const res = await axios.get('/api/auth/csrf-token', { withCredentials: true });
    return res.data.csrfToken;
  } catch {
    return '';
  }
}

// Request interceptor to ensure CSRF token is present on state-mutating requests
api.interceptors.request.use(async (config) => {
  const method = config.method?.toUpperCase();
  if (method && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    if (!csrfTokenPromise) {
      csrfTokenPromise = fetchCsrfToken();
    }
    const token = await csrfTokenPromise;
    if (token) {
      config.headers['x-csrf-token'] = token;
    }
  }
  return config;
});

// Response interceptor to refresh CSRF token on 403 CSRF error
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 403 && error.response?.data?.error?.code === 'CSRF_ERROR') {
      csrfTokenPromise = fetchCsrfToken();
      const newToken = await csrfTokenPromise;
      if (newToken && error.config) {
        error.config.headers['x-csrf-token'] = newToken;
        return api.request(error.config);
      }
    }
    return Promise.reject(error);
  }
);

