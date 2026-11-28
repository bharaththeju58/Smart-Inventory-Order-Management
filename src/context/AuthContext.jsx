import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService.js';
import { setInMemoryAuthToken } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [needsAdminSetup, setNeedsAdminSetup] = useState(false);
  const [connectionError, setConnectionError] = useState('');

  const checkSession = useCallback(async () => {
    setLoading(true);
    setConnectionError('');
    try {
      const status = await authService.getSetupStatus();
      if (status?.databaseConnected === false) {
        setConnectionError('Backend database is disconnected. Verify MONGODB_URI configuration.');
      }
      setNeedsAdminSetup(Boolean(status?.needsAdminSetup));
      if (!status?.needsAdminSetup) {
        try {
          const me = await authService.getMe();
          setUser(me);
        } catch {
          setUser(null);
          setInMemoryAuthToken(null);
        }
      } else {
        setUser(null);
      }
    } catch (err) {
      setUser(null);
      setConnectionError(
        err?.response?.data?.message ||
          err?.message ||
          'Unable to reach the SmartStock authentication API.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  const login = useCallback(async (credentials) => {
    const res = await authService.login(credentials);
    setUser(res.user);
    setNeedsAdminSetup(false);
    setConnectionError('');
    return res.user;
  }, []);

  const setupAdmin = useCallback(async (payload) => {
    const res = await authService.setupAdmin(payload);
    setUser(res.user);
    setNeedsAdminSetup(false);
    setConnectionError('');
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
  }, []);

  const hasRole = useCallback(
    (...roles) => {
      if (!user) return false;
      return roles.includes(user.role);
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        needsAdminSetup,
        connectionError,
        isAuthenticated: Boolean(user),
        login,
        setupAdmin,
        logout,
        hasRole,
        refreshSession: checkSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
