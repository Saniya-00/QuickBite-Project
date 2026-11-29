import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Lock,
  Mail,
  ArrowRight,
  AlertCircle,
  ShieldCheck,
  ChefHat,
  User,
  Bike,
  Shield,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useAuth, getDefaultRouteForRole, ROLE_META } from '../context/AuthContext';
import { UserRole } from '../types/api';
import { QuickBiteLogo } from '../components/common/QuickBiteLogo';
import { CaptchaField } from '../components/common/CaptchaField';

const ROLE_OPTIONS: { role: UserRole; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { role: 'CUSTOMER', label: 'Customer', icon: User },
  { role: 'RESTAURANT', label: 'Restaurant', icon: ChefHat },
  { role: 'DELIVERY_PARTNER', label: 'Delivery', icon: Bike },
  { role: 'ADMIN', label: 'Admin', icon: Shield },
];

const DEMO_ACCOUNTS: Record<UserRole, { email: string; password: string }> = {
  CUSTOMER: { email: 'customer@quickbite.io', password: 'password123' },
  RESTAURANT: { email: 'chef.bistro@quickbite.io', password: 'password123' },
  DELIVERY_PARTNER: { email: 'rider.alex@quickbite.io', password: 'password123' },
  ADMIN: { email: 'admin@quickbite.io', password: 'password123' },
};

export const LoginPage: React.FC = () => {
  const [preferredRole, setPreferredRole] = useState<UserRole>('CUSTOMER');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [captchaId, setCaptchaId] = useState('');
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const [captchaRefresh, setCaptchaRefresh] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = (location.state as { from?: { pathname: string } })?.from?.pathname;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      // Navigation is determined solely by the backend-verified JWT role, never client selection
      const verifiedUser = await login({ email, password, captchaId, captchaAnswer }, rememberMe);
      const target =
        verifiedUser.role === 'CUSTOMER' && from && !from.startsWith('/login')
          ? from
          : getDefaultRouteForRole(verifiedUser.role);
      navigate(target, { replace: true });
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Authentication failed. Please check your credentials.');
      setCaptchaAnswer('');
      setCaptchaRefresh((prev) => prev + 1);
    } finally {
      setIsSubmitting(false);
    }
  };

  const fillQuickDemo = (role: UserRole) => {
    setPreferredRole(role);
    setEmail(DEMO_ACCOUNTS[role].email);
    setPassword(DEMO_ACCOUNTS[role].password);
    setError(null);
  };

  return (
    <div className="pt-28 pb-20 min-h-screen bg-[#FAF8F5] flex items-center justify-center px-4">
      <div className="max-w-lg w-full bg-white rounded-4xl p-8 sm:p-10 border border-warm-200 shadow-2xl space-y-6">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <QuickBiteLogo size="lg" theme="light" showHelmetGlow={true} />
          </div>
          <h1 className="text-2xl font-black font-editorial text-[#14171B]">
            Sign In to QuickBite
          </h1>
          <p className="text-xs text-charcoal-700">
            Access is authorized automatically by your verified JWT role.
          </p>
        </div>

        {/* Navigation Preference / Demo Persona Helper */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-charcoal-700 uppercase tracking-wider">
              Portal View (Demo Fill)
            </span>
            <span className="text-[10px] text-charcoal-600">JWT role governs actual access</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {ROLE_OPTIONS.map(({ role, label, icon: Icon }) => {
              const active = preferredRole === role;
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => fillQuickDemo(role)}
                  className={`p-2.5 rounded-2xl border text-xs font-bold flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    active
                      ? 'bg-[#FF5A1F] text-white border-tangerine-600 shadow-glow-tangerine'
                      : 'bg-warm-50 text-charcoal-700 border-warm-200 hover:bg-warm-100'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-[#FF5A1F]'}`} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-charcoal-600 text-center">
            {ROLE_META[preferredRole].description}
          </p>
          {preferredRole === 'DELIVERY_PARTNER' && (
            <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
              {[
                { label: 'Rider 1 (Alex)', email: 'rider.alex@quickbite.io' },
                { label: 'Rider 2 (Priya)', email: 'rider.priya@quickbite.io' },
                { label: 'Rider 3 (Karthik)', email: 'rider.karthik@quickbite.io' },
              ].map((r) => (
                <button
                  key={r.email}
                  type="button"
                  onClick={() => {
                    setEmail(r.email);
                    setPassword('password123');
                    setError(null);
                  }}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold border cursor-pointer ${
                    email === r.email
                      ? 'bg-[#14171B] text-white border-[#14171B]'
                      : 'bg-warm-50 text-charcoal-700 border-warm-200 hover:bg-warm-100'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-charcoal-700 uppercase tracking-wider mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-charcoal-700 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@quickbite.io"
                className="w-full pl-11 pr-4 py-3 bg-warm-50 border border-warm-200 rounded-xl text-sm text-[#14171B] focus:outline-none focus:ring-2 focus:ring-[#FF5A1F]/30 focus:border-[#FF5A1F] transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-charcoal-700 uppercase tracking-wider mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-charcoal-700 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-11 pr-11 py-3 bg-warm-50 border border-warm-200 rounded-xl text-sm text-[#14171B] focus:outline-none focus:ring-2 focus:ring-[#FF5A1F]/30 focus:border-[#FF5A1F] transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-charcoal-600 hover:text-[#14171B] cursor-pointer p-1"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs">
            <label className="inline-flex items-center gap-2 text-charcoal-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-warm-300 text-[#FF5A1F] focus:ring-[#FF5A1F]"
              />
              <span>Remember me on this device</span>
            </label>
          </div>

          <CaptchaField
            value={captchaAnswer}
            onChange={setCaptchaAnswer}
            onCaptchaIdChange={setCaptchaId}
            refreshTrigger={captchaRefresh}
          />

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 bg-[#FF5A1F] hover:bg-tangerine-600 disabled:opacity-60 text-white font-bold rounded-2xl flex items-center justify-center gap-2 shadow-glow-tangerine transition-all text-sm active:scale-95 cursor-pointer"
          >
            {isSubmitting ? (
              <span>Verifying JWT &amp; Signing In...</span>
            ) : (
              <>
                <span>Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="text-center text-xs text-charcoal-700 space-y-2 pt-2 border-t border-warm-100">
          <p>
            New to QuickBite?{' '}
            <Link to="/register" className="text-[#FF5A1F] font-bold hover:underline">
              Create an Account
            </Link>
          </p>
          <p>
            Restaurant owner?{' '}
            <Link to="/restaurant/apply" className="text-[#FF5A1F] font-bold hover:underline">
              Apply for Partner Onboarding
            </Link>
            {' · '}
            <Link to="/restaurant/application-status" className="text-[#FF5A1F] font-bold hover:underline">
              Check Application Status
            </Link>
          </p>

          <div className="flex items-center justify-center gap-1 text-[11px] text-charcoal-600 pt-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[#22C55E]" />
            <span>JWT Security &amp; Gateway RBAC Enforcement</span>
          </div>
        </div>
      </div>
    </div>
  );
};
