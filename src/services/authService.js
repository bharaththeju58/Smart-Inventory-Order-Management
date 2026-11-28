import api, { setInMemoryAuthToken } from './api.js';

function assertJsonData(data, fallbackMessage) {
  if (!data || typeof data !== 'object' || !data.data) {
    throw new Error(fallbackMessage);
  }
  return data.data;
}

export const authService = {
  async getSetupStatus() {
    const { data } = await api.get('/auth/setup-status');
    return assertJsonData(
      data,
      'Authentication server returned an invalid response for setup status.'
    );
  },

  async setupAdmin(payload) {
    const { data } = await api.post('/auth/setup', payload);
    const result = assertJsonData(
      data,
      'Authentication server returned an invalid setup response.'
    );
    if (result?.token) {
      setInMemoryAuthToken(result.token);
    }
    return result;
  },

  async login(credentials) {
    const { data } = await api.post('/auth/login', credentials);
    const result = assertJsonData(
      data,
      'Authentication server returned an invalid login response.'
    );
    if (result?.token) {
      setInMemoryAuthToken(result.token);
    }
    return result;
  },

  async logout() {
    try {
      await api.post('/auth/logout');
    } finally {
      setInMemoryAuthToken(null);
    }
  },

  async getMe() {
    const { data } = await api.get('/auth/me');
    return data.data.user;
  },
};
