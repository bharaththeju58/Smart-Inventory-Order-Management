import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Eye, EyeOff, Lock, Mail, PackageCheck, ShieldCheck, User as UserIcon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { getErrorMessage } from '../../utils/formatters.js';

export default function LoginPage() {
  const { login, setupAdmin, needsAdminSetup, connectionError } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [seedSampleData, setSeedSampleData] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (needsAdminSetup && name.trim().length < 2) {
      setFormError('Administrator name must be at least 2 characters.');
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (!password || (needsAdminSetup && password.length < 8)) {
      setFormError(
        needsAdminSetup
          ? 'Password must be at least 8 characters.'
          : 'Please enter your password.'
      );
      return;
    }

    setSubmitting(true);
    try {
      if (needsAdminSetup) {
        await setupAdmin({
          name: name.trim(),
          email: email.trim(),
          password,
          seedSampleData,
        });
        toast.success('Workspace initialized and administrator signed in.');
      } else {
        await login({
          email: email.trim(),
          password,
          rememberMe,
        });
        toast.success('Signed in successfully.');
      }
      navigate('/', { replace: true });
    } catch (err) {
      const msg = getErrorMessage(err, 'Authentication failed.');
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] flex flex-col justify-center items-center px-4 py-10">
      <div className="w-full max-w-md">
        {/* Brand Header */}
        <div className="flex flex-col items-center mb-6 text-center">
          <div className="w-12 h-12 rounded-xl bg-[#232F3E] text-[#FF9900] flex items-center justify-center shadow-sm mb-3">
            <PackageCheck className="w-7 h-7" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold text-[#1F2937] tracking-tight">
            SmartStock OMS
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Smart Inventory & Order Management System
          </p>
        </div>

        {/* Centered Login / First-Run Setup Card */}
        <div className="bg-white rounded-xl border border-[#E5E7EB] shadow-sm p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="text-lg font-bold text-[#1F2937]">
              {needsAdminSetup ? 'Initialize Workspace & Admin Account' : 'Sign in to your account'}
            </h2>
            <p className="text-xs text-[#64748B] mt-1">
              {needsAdminSetup
                ? 'Create the primary administrator account to secure this installation.'
                : 'Enter your work email and password to access your role workspace.'}
            </p>
          </div>

          {(connectionError || formError) && (
            <div
              role="alert"
              className="mb-4 px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-[#DC2626]"
            >
              {formError || connectionError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {needsAdminSetup && (
              <div>
                <label htmlFor="setup-name" className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                  Administrator Full Name
                </label>
                <div className="relative">
                  <UserIcon
                    className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    id="setup-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Jordan Taylor"
                    className="w-full pl-9 pr-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF9900] focus:border-[#FF9900]"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="login-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full pl-9 pr-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF9900] focus:border-[#FF9900]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete={needsAdminSetup ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={needsAdminSetup ? 'Minimum 8 characters' : 'Enter your password'}
                  className="w-full pl-9 pr-10 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF9900] focus:border-[#FF9900]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#1F2937]"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {needsAdminSetup ? (
              <label className="flex items-start gap-2.5 p-3 rounded-lg bg-slate-50 border border-[#E5E7EB] cursor-pointer">
                <input
                  type="checkbox"
                  checked={seedSampleData}
                  onChange={(e) => setSeedSampleData(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-[#FF9900] focus:ring-[#FF9900]"
                />
                <span className="text-xs text-[#37475A]">
                  <span className="font-semibold text-[#1F2937] block">
                    Populate sample retail catalog & orders
                  </span>
                  Loads 5 categories, 5 suppliers, 20 products, 10 customer orders, and team role
                  accounts for testing.
                </span>
              </label>
            ) : (
              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-2 text-xs text-[#37475A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-slate-300 text-[#FF9900] focus:ring-[#FF9900]"
                  />
                  <span>Keep me signed in for 7 days</span>
                </label>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-lg bg-[#FF9900] hover:bg-[#e68a00] text-[#232F3E] font-bold text-sm transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {submitting ? (
                <span>{needsAdminSetup ? 'Initializing Workspace...' : 'Signing In...'}</span>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>{needsAdminSetup ? 'Create Admin & Continue' : 'Sign In'}</span>
                </>
              )}
            </button>
          </form>
        </div>

        <p className="mt-4 text-center text-xs text-[#64748B]">
          Role-based access enforced server-side via encrypted JWT session cookies.
        </p>
      </div>
    </div>
  );
}
