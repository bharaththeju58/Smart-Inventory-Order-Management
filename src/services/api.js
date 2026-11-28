import axios from 'axios';

let inMemoryAuthToken = null;

export function setInMemoryAuthToken(token) {
  inMemoryAuthToken = token || null;
}

export function getInMemoryAuthToken() {
  return inMemoryAuthToken;
}

export function resolveApiBaseUrl() {
  const raw = (import.meta.env?.VITE_API_URL || '').trim();
  if (!raw) {
    return '/api';
  }
  const normalized = raw.replace(/\/+$/, '');
  return normalized.endsWith('/api') ? normalized : `${normalized}/api`;
}

export const API_BASE_URL = resolveApiBaseUrl();

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
});

api.interceptors.request.use((config) => {
  if (inMemoryAuthToken) {
    config.headers.Authorization = `Bearer ${inMemoryAuthToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    if (
      typeof response.data === 'string' &&
      /^\s*<!doctype\s+html/i.test(response.data)
    ) {
      return Promise.reject(
        new Error(
          'API request returned HTML instead of JSON. Configure VITE_API_URL or a Vercel /api proxy rewrite to your backend.'
        )
      );
    }
    return response;
  },
  (error) => {
    if (error?.response?.status === 401 && inMemoryAuthToken) {
      inMemoryAuthToken = null;
    }
    return Promise.reject(error);
  }
);

export default api;
