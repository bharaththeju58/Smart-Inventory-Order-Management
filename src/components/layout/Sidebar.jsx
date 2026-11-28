import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  FolderTree,
  Truck,
  Boxes,
  ArrowLeftRight,
  ShoppingCart,
  AlertTriangle,
  BarChart3,
  Users,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useApp } from '../../context/AppContext.jsx';

export default function Sidebar() {
  const { user, logout } = useAuth();
  const { sidebarCollapsed, toggleSidebar, mobileMenuOpen, setMobileMenuOpen, lowStockCount } =
    useApp();
  const navigate = useNavigate();

  const role = user?.role;

  const navItems = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true, roles: ['admin', 'inventory_manager', 'sales_employee', 'viewer'] },
    { to: '/products', label: 'Products', icon: Package, roles: ['admin', 'inventory_manager', 'sales_employee', 'viewer'] },
    { to: '/categories', label: 'Categories', icon: FolderTree, roles: ['admin', 'inventory_manager', 'sales_employee', 'viewer'] },
    { to: '/suppliers', label: 'Suppliers', icon: Truck, roles: ['admin', 'inventory_manager', 'sales_employee', 'viewer'] },
    { to: '/inventory', label: 'Inventory', icon: Boxes, roles: ['admin', 'inventory_manager', 'sales_employee', 'viewer'] },
    { to: '/stock-movements', label: 'Stock Movements', icon: ArrowLeftRight, roles: ['admin', 'inventory_manager', 'viewer'] },
    { to: '/orders', label: 'Orders', icon: ShoppingCart, roles: ['admin', 'inventory_manager', 'sales_employee', 'viewer'] },
    { to: '/low-stock', label: 'Low Stock Alerts', icon: AlertTriangle, badge: lowStockCount, roles: ['admin', 'inventory_manager', 'sales_employee', 'viewer'] },
    { to: '/reports', label: 'Reports', icon: BarChart3, roles: ['admin', 'inventory_manager', 'sales_employee', 'viewer'] },
    { to: '/users', label: 'User Management', icon: Users, roles: ['admin'] },
    { to: '/settings', label: 'Settings', icon: Settings, roles: ['admin', 'inventory_manager', 'sales_employee', 'viewer'] },
  ];

  const visibleItems = navItems.filter((item) => item.roles.includes(role));

  const handleLogout = async () => {
    setMobileMenuOpen(false);
    await logout();
    navigate('/login');
  };

  const renderLinks = (isMobile = false) => (
    <div className="flex flex-col h-full justify-between py-4">
      <nav aria-label="Main navigation" className="px-3 space-y-1">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const collapsed = !isMobile && sidebarCollapsed;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => isMobile && setMobileMenuOpen(false)}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                `flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#232F3E] text-white'
                    : 'text-[#37475A] hover:bg-slate-100 hover:text-[#1F2937]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-[#FF9900]' : 'text-[#64748B]'
                      }`}
                      aria-hidden="true"
                    />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </span>
                  {!collapsed && item.badge > 0 && (
                    <span
                      className={`px-1.5 py-0.5 text-[11px] font-bold rounded tabular-nums shrink-0 ${
                        isActive
                          ? 'bg-[#FF9900] text-[#232F3E]'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="px-3 pt-4 border-t border-[#E5E7EB] space-y-1">
        <button
          type="button"
          onClick={handleLogout}
          title={!isMobile && sidebarCollapsed ? 'Logout' : undefined}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-[#DC2626] hover:bg-red-50 transition-colors"
        >
          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
          {(isMobile || !sidebarCollapsed) && <span>Logout</span>}
        </button>

        {!isMobile && (
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#64748B] hover:bg-slate-100 hover:text-[#1F2937] transition-colors"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            ) : (
              <>
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                <span>Collapse Sidebar</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`no-print hidden lg:block bg-white border-r border-[#E5E7EB] shrink-0 transition-all duration-200 ${
          sidebarCollapsed ? 'w-[72px]' : 'w-60'
        }`}
      >
        <div className="sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto">
          {renderLinks(false)}
        </div>
      </aside>

      {/* Mobile Slide-out Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#232F3E]/50"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-64 max-w-[80vw] bg-white h-full shadow-xl flex flex-col z-10">
            <div className="h-16 px-4 bg-[#232F3E] text-white flex items-center justify-between">
              <span className="font-display font-bold text-sm">SmartStock OMS</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 rounded-lg text-slate-300 hover:bg-[#37475A]"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{renderLinks(true)}</div>
          </aside>
        </div>
      )}
    </>
  );
}
