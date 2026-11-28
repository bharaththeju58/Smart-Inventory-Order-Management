import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api.js';
import { useAuth } from './AuthContext.jsx';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [lowStockAlerts, setLowStockAlerts] = useState([]);
  const [lowStockCount, setLowStockCount] = useState(0);

  const refreshLowStockAlerts = useCallback(async () => {
    if (!isAuthenticated) {
      setLowStockAlerts([]);
      setLowStockCount(0);
      return;
    }
    try {
      const { data } = await api.get('/inventory/low-stock', {
        params: { limit: 6, page: 1 },
      });
      setLowStockAlerts(data.data || []);
      setLowStockCount(data.pagination?.total || 0);
    } catch {
      // ignore silent refresh failures
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshLowStockAlerts();
  }, [refreshLowStockAlerts]);

  return (
    <AppContext.Provider
      value={{
        sidebarCollapsed,
        setSidebarCollapsed,
        toggleSidebar: () => setSidebarCollapsed((c) => !c),
        mobileMenuOpen,
        setMobileMenuOpen,
        lowStockAlerts,
        lowStockCount,
        refreshLowStockAlerts,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
