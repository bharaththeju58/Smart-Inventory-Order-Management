import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { AppProvider } from './context/AppContext.jsx';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';

import LoginPage from './pages/auth/LoginPage.jsx';
import AccessDeniedPage from './pages/auth/AccessDeniedPage.jsx';
import DashboardPage from './pages/dashboard/DashboardPage.jsx';
import ProductsPage from './pages/products/ProductsPage.jsx';
import ProductDetailPage from './pages/products/ProductDetailPage.jsx';
import CategoriesPage from './pages/categories/CategoriesPage.jsx';
import SuppliersPage from './pages/suppliers/SuppliersPage.jsx';
import SupplierDetailPage from './pages/suppliers/SupplierDetailPage.jsx';
import InventoryPage from './pages/inventory/InventoryPage.jsx';
import StockMovementsPage from './pages/inventory/StockMovementsPage.jsx';
import LowStockAlertsPage from './pages/inventory/LowStockAlertsPage.jsx';
import OrdersPage from './pages/orders/OrdersPage.jsx';
import CreateOrderPage from './pages/orders/CreateOrderPage.jsx';
import OrderDetailPage from './pages/orders/OrderDetailPage.jsx';
import ReportsPage from './pages/reports/ReportsPage.jsx';
import UsersPage from './pages/users/UsersPage.jsx';
import SettingsPage from './pages/users/SettingsPage.jsx';

function PublicLoginRoute() {
  const { isAuthenticated, loading } = useAuth();
  if (!loading && isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  return <LoginPage />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppProvider>
          <Routes>
            {/* Public Route */}
            <Route path="/login" element={<PublicLoginRoute />} />

            {/* Authenticated Layout & Protected Role Routes */}
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<DashboardPage />} />
              <Route path="products" element={<ProductsPage />} />
              <Route path="products/:id" element={<ProductDetailPage />} />
              <Route path="categories" element={<CategoriesPage />} />
              <Route path="suppliers" element={<SuppliersPage />} />
              <Route path="suppliers/:id" element={<SupplierDetailPage />} />
              <Route path="inventory" element={<InventoryPage />} />
              <Route
                path="stock-movements"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'inventory_manager', 'viewer']}>
                    <StockMovementsPage />
                  </ProtectedRoute>
                }
              />
              <Route path="low-stock" element={<LowStockAlertsPage />} />
              <Route path="orders" element={<OrdersPage />} />
              <Route
                path="orders/new"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'sales_employee']}>
                    <CreateOrderPage />
                  </ProtectedRoute>
                }
              />
              <Route path="orders/:id" element={<OrderDetailPage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route
                path="users"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <UsersPage />
                  </ProtectedRoute>
                }
              />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="unauthorized" element={<AccessDeniedPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>

          <ToastContainer
            position="bottom-right"
            autoClose={3500}
            hideProgressBar={false}
            newestOnTop
            closeOnClick
            pauseOnHover
            theme="light"
          />
        </AppProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
