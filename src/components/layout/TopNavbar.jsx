import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  PackageCheck,
  Search,
  Settings,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { formatRoleLabel } from '../../utils/formatters.js';

export default function TopNavbar() {
  const { user, logout } = useAuth();
  const { setMobileMenuOpen, lowStockAlerts, lowStockCount } = useApp();
  const navigate = useNavigate();

  const [searchScope, setSearchScope] = useState('products');
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (searchScope === 'orders') {
      navigate(q ? `/orders?search=${encodeURIComponent(q)}` : '/orders');
    } else if (searchScope === 'suppliers') {
      navigate(q ? `/suppliers?search=${encodeURIComponent(q)}` : '/suppliers');
    } else {
      navigate(q ? `/products?search=${encodeURIComponent(q)}` : '/products');
    }
  };

  const handleLogout = async () => {
    setProfileOpen(false);
    await logout();
    navigate('/login');
  };

  const initials = (user?.name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="no-print sticky top-0 z-30 h-16 bg-[#232F3E] text-white border-b border-[#37475A] px-4 lg:px-6 flex items-center justify-between gap-4">
      {/* Left: Mobile drawer toggle + Brand */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 rounded-lg text-slate-200 hover:bg-[#37475A] transition-colors"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>

        <Link to="/" className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <div className="w-8 h-8 rounded-lg bg-[#FF9900] text-[#232F3E] flex items-center justify-center">
            <PackageCheck className="w-5 h-5" aria-hidden="true" />
          </div>
          <span className="font-display font-bold text-base tracking-tight text-white">
            SmartStock OMS
          </span>
        </Link>
      </div>

      {/* Center: Amazon-inspired Global Search Bar */}
      <form
        onSubmit={handleGlobalSearch}
        className="hidden md:flex flex-1 max-w-xl items-center bg-white rounded-lg overflow-hidden border border-transparent focus-within:ring-2 focus-within:ring-[#FF9900]"
      >
        <label htmlFor="global-search-scope" className="sr-only">
          Search scope
        </label>
        <select
          id="global-search-scope"
          value={searchScope}
          onChange={(e) => setSearchScope(e.target.value)}
          className="h-9 pl-3 pr-2 text-xs font-medium text-[#1F2937] bg-slate-100 border-r border-[#E5E7EB] focus:outline-none cursor-pointer"
        >
          <option value="products">Products</option>
          <option value="orders">Orders</option>
          <option value="suppliers">Suppliers</option>
        </select>

        <label htmlFor="global-search-input" className="sr-only">
          Search catalog, SKUs, or orders
        </label>
        <input
          id="global-search-input"
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search products, SKUs, orders, or customers..."
          className="flex-1 h-9 px-3 text-sm text-[#1F2937] placeholder:text-[#64748B] focus:outline-none"
        />

        <button
          type="submit"
          aria-label="Run global search"
          className="h-9 px-3.5 bg-[#FF9900] hover:bg-[#e68a00] text-[#232F3E] flex items-center justify-center transition-colors"
        >
          <Search className="w-4 h-4" aria-hidden="true" />
        </button>
      </form>

      {/* Right: Low-Stock Notifications + Profile Dropdown */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((o) => !o)}
            aria-label={`Low stock notifications (${lowStockCount})`}
            aria-expanded={notifOpen}
            className="relative p-2 rounded-lg text-slate-200 hover:bg-[#37475A] transition-colors"
          >
            <Bell className="w-5 h-5" aria-hidden="true" />
            {lowStockCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF9900] text-[#232F3E] text-[10px] font-bold flex items-center justify-center tabular-nums">
                {lowStockCount > 99 ? '99+' : lowStockCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white text-[#1F2937] rounded-xl border border-[#E5E7EB] shadow-lg overflow-hidden z-40">
              <div className="px-4 py-3 border-b border-[#E5E7EB] flex items-center justify-between">
                <span className="text-xs font-bold text-[#1F2937]">Low Stock Alerts</span>
                <span className="text-xs font-medium text-[#64748B] tabular-nums">
                  {lowStockCount} item(s)
                </span>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-[#E5E7EB]">
                {lowStockAlerts.length === 0 ? (
                  <p className="px-4 py-6 text-xs text-center text-[#64748B]">
                    All active products are above their reorder levels.
                  </p>
                ) : (
                  lowStockAlerts.map((item) => (
                    <Link
                      key={item._id}
                      to="/low-stock"
                      onClick={() => setNotifOpen(false)}
                      className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-slate-50 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#1F2937] truncate">{item.name}</p>
                        <p className="text-[11px] text-[#64748B] font-mono-num">
                          {item.SKU} · Reorder at {item.reorderLevel}
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold tabular-nums shrink-0 ${
                          item.quantity === 0 ? 'text-[#DC2626]' : 'text-[#D97706]'
                        }`}
                      >
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        {item.quantity}
                      </span>
                    </Link>
                  ))
                )}
              </div>
              <div className="px-4 py-2.5 bg-slate-50 border-t border-[#E5E7EB]">
                <Link
                  to="/low-stock"
                  onClick={() => setNotifOpen(false)}
                  className="block text-center text-xs font-semibold text-[#232F3E] hover:text-[#FF9900]"
                >
                  View All Low Stock Alerts
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Profile Dropdown */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => setProfileOpen((o) => !o)}
            aria-expanded={profileOpen}
            aria-label="Account menu"
            className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-[#37475A] transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-[#37475A] border border-slate-500 flex items-center justify-center text-xs font-bold text-white shrink-0">
              {initials}
            </div>
            <div className="hidden sm:block text-left leading-tight">
              <p className="text-xs font-semibold text-white max-w-[130px] truncate">
                {user?.name}
              </p>
              <p className="text-[11px] text-slate-300">{formatRoleLabel(user?.role)}</p>
            </div>
            <ChevronDown className="w-4 h-4 text-slate-300 shrink-0" aria-hidden="true" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white text-[#1F2937] rounded-xl border border-[#E5E7EB] shadow-lg overflow-hidden z-40">
              <div className="px-4 py-3 border-b border-[#E5E7EB]">
                <p className="text-xs font-semibold text-[#1F2937] truncate">{user?.name}</p>
                <p className="text-[11px] text-[#64748B] truncate">{user?.email}</p>
                <p className="text-[11px] font-medium text-[#37475A] mt-0.5">
                  {formatRoleLabel(user?.role)}
                </p>
              </div>
              <div className="py-1">
                <Link
                  to="/settings"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#1F2937] hover:bg-slate-50"
                >
                  <Settings className="w-4 h-4 text-[#64748B]" aria-hidden="true" />
                  <span>Account Settings</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#DC2626] hover:bg-red-50 text-left"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
