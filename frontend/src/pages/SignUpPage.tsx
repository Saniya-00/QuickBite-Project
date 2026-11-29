import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Lock,
  Mail,
  ArrowRight,
  AlertCircle,
  ShieldCheck,
  User,
  ChefHat,
  Bike,
  Check,
  Clock,
  Eye,
  EyeOff,
  Building2,
  MapPin,
  Phone,
} from 'lucide-react';
import { useAuth, getDefaultRouteForRole, ROLE_META } from '../context/AuthContext';
import { UserRole } from '../types/api';
import { QuickBiteLogo } from '../components/common/QuickBiteLogo';
import { CaptchaField } from '../components/common/CaptchaField';

type PublicRole = Exclude<UserRole, 'ADMIN'>;
type PasswordStrength = 'Weak' | 'Medium' | 'Strong';

const PUBLIC_ROLES: { role: PublicRole; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { role: 'CUSTOMER', label: 'Customer', icon: User },
  { role: 'RESTAURANT', label: 'Restaurant', icon: ChefHat },
  { role: 'DELIVERY_PARTNER', label: 'Delivery Partner', icon: Bike },
];

function evaluatePassword(password: string): {
  hasMinLength: boolean;
  hasUppercase: boolean;
  hasSpecial: boolean;
  isValid: boolean;
  strength: PasswordStrength;
} {
  const hasMinLength = password.length >= 6;
  const hasUppercase = /[A-Z]/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);
  const isValid = hasMinLength && hasUppercase && hasSpecial;

  const requiredCount = [hasMinLength, hasUppercase, hasSpecial].filter(Boolean).length;
  let strength: PasswordStrength = 'Weak';
  if (isValid && password.length >= 8 && /[a-z]/.test(password) && /[0-9]/.test(password)) {
    strength = 'Strong';
  } else if (hasMinLength && requiredCount >= 2) {
    strength = 'Medium';
  }

  return { hasMinLength, hasUppercase, hasSpecial, isValid, strength };
}

export const SignUpPage: React.FC = () => {
  const [selectedRole, setSelectedRole] = useState<PublicRole>('CUSTOMER');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [businessAddress, setBusinessAddress] = useState('');
  const [vehicleInfo, setVehicleInfo] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [captchaId, setCaptchaId] = useState('');
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const [captchaRefresh, setCaptchaRefresh] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pendingNotice, setPendingNotice] = useState<{ email: string; role: PublicRole } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();
  const passwordEval = evaluatePassword(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!passwordEval.isValid) {
      setError('Password must be at least 6 characters and include at least one capital letter and one special character.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);

    try {
      const createdUser = await register({
        email,
        password,
        role: selectedRole,
        fullName,
        phone,
        address: selectedRole === 'CUSTOMER' ? address : undefined,
        businessName: selectedRole === 'RESTAURANT' ? businessName : undefined,
        businessAddress: selectedRole === 'RESTAURANT' ? businessAddress : undefined,
        vehicleInfo: selectedRole === 'DELIVERY_PARTNER' ? vehicleInfo : undefined,
        captchaId,
        captchaAnswer,
      });

      if (createdUser.approvalStatus === 'PENDING') {
        setPendingNotice({ email: createdUser.email, role: selectedRole });
        return;
      }

      navigate(getDefaultRouteForRole(createdUser.role), { replace: true });
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Registration failed. Please verify your inputs.');
      setCaptchaAnswer('');
      setCaptchaRefresh((prev) => prev + 1);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (pendingNotice) {
    return (
      <div className="pt-28 pb-20 min-h-screen bg-[#FAF8F5] flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white rounded-4xl p-8 border border-warm-200 shadow-2xl text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
            <Clock className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-amber-100 text-amber-800">
              Pending Admin Approval
            </span>
            <h1 className="text-2xl font-black font-editorial text-[#14171B]">
              Application Received
            </h1>
            <p className="text-sm text-charcoal-700">
              Your <span className="font-bold">{ROLE_META[pendingNotice.role].label}</span> account (
              <span className="font-mono text-xs">{pendingNotice.email}</span>) has been registered and is waiting for administrator approval before sign-in is enabled.
            </p>
          </div>
          <Link
            to="/login"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#FF5A1F] hover:bg-tangerine-600 text-white text-sm font-bold rounded-2xl shadow-glow-tangerine transition-all"
          >
            <span>Back to Sign In</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-28 pb-20 min-h-screen bg-[#FAF8F5] flex items-center justify-center px-4">
      <div className="max-w-lg w-full bg-white rounded-4xl p-8 sm:p-10 border border-warm-200 shadow-2xl space-y-6">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <QuickBiteLogo size="lg" theme="light" showHelmetGlow={true} />
          </div>
          <h1 className="text-2xl font-black font-editorial text-[#14171B]">
            Create a QuickBite Account
          </h1>
          <p className="text-xs text-charcoal-700">
            Register as a Customer, Restaurant Partner, or Delivery Partner. (Admin accounts cannot be self-registered.)
          </p>
        </div>

        {/* Public 3-Role Selector */}
        <div className="space-y-2">
          <label className="block text-[11px] font-bold text-charcoal-700 uppercase tracking-wider">
            Account Type
          </label>
          <div className="grid grid-cols-3 gap-2">
            {PUBLIC_ROLES.map(({ role, label, icon: Icon }) => {
              const active = selectedRole === role;
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => setSelectedRole(role)}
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
            {ROLE_META[selectedRole].description}
            {selectedRole !== 'CUSTOMER' && ' · Requires Admin approval before first sign-in.'}
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {selectedRole === 'RESTAURANT' ? (
          <div className="p-6 rounded-3xl bg-warm-50 border border-warm-200 space-y-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#FF5A1F]/10 text-[#FF5A1F] flex items-center justify-center mx-auto">
              <Building2 className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-black font-editorial text-[#14171B]">
                Verified Restaurant Onboarding Required
              </h2>
              <p className="text-xs text-charcoal-700 leading-relaxed">
                Restaurant partners submit their business registration, food licence, logo, and supporting documents via our dedicated onboarding portal. Admin notifications and your activation link are issued from there.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <Link
                to="/restaurant/apply"
                className="flex-1 py-3 px-4 bg-[#FF5A1F] hover:bg-tangerine-600 text-white font-bold rounded-2xl text-xs inline-flex items-center justify-center gap-2 shadow-glow-tangerine"
              >
                <span>Open Restaurant Application</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/restaurant/application-status"
                className="py-3 px-4 bg-white border border-warm-200 hover:bg-warm-100 text-[#14171B] font-bold rounded-2xl text-xs inline-flex items-center justify-center"
              >
                Track Status
              </Link>
            </div>
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-charcoal-700 uppercase tracking-wider mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-charcoal-700 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full pl-10 pr-3 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-sm text-[#14171B] focus:outline-none focus:ring-2 focus:ring-[#FF5A1F]/30 focus:border-[#FF5A1F]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-charcoal-700 uppercase tracking-wider mb-1.5">
                Phone Number
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-charcoal-700 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full pl-10 pr-3 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-sm text-[#14171B] focus:outline-none focus:ring-2 focus:ring-[#FF5A1F]/30 focus:border-[#FF5A1F]"
                />
              </div>
            </div>
          </div>

          {selectedRole === 'CUSTOMER' && (
            <div>
              <label className="block text-xs font-bold text-charcoal-700 uppercase tracking-wider mb-1.5">
                Delivery Address
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-charcoal-700 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street, neighborhood, city"
                  className="w-full pl-10 pr-3 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-sm text-[#14171B] focus:outline-none focus:ring-2 focus:ring-[#FF5A1F]/30 focus:border-[#FF5A1F]"
                />
              </div>
            </div>
          )}

          {selectedRole === 'DELIVERY_PARTNER' && (
            <div>
              <label className="block text-xs font-bold text-charcoal-700 uppercase tracking-wider mb-1.5">
                Vehicle &amp; License Info
              </label>
              <div className="relative">
                <Bike className="w-4 h-4 text-charcoal-700 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={vehicleInfo}
                  onChange={(e) => setVehicleInfo(e.target.value)}
                  placeholder="e.g. Electric Scooter - KA-01-QB-404"
                  className="w-full pl-10 pr-3 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-sm text-[#14171B] focus:outline-none focus:ring-2 focus:ring-[#FF5A1F]/30 focus:border-[#FF5A1F]"
                />
              </div>
            </div>
          )}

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
              Password (Min 6 Chars, 1 Capital, 1 Special)
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-charcoal-700 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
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

            {password.length > 0 && (
              <div className="mt-2.5 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-charcoal-600">Password Strength</span>
                  <span
                    className={
                      passwordEval.strength === 'Strong'
                        ? 'text-[#22C55E]'
                        : passwordEval.strength === 'Medium'
                        ? 'text-amber-600'
                        : 'text-rose-600'
                    }
                  >
                    {passwordEval.strength}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 h-1.5">
                  <div
                    className={`rounded-full transition-colors ${
                      passwordEval.strength === 'Strong'
                        ? 'bg-[#22C55E]'
                        : passwordEval.strength === 'Medium'
                        ? 'bg-amber-500'
                        : 'bg-rose-500'
                    }`}
                  />
                  <div
                    className={`rounded-full transition-colors ${
                      passwordEval.strength === 'Strong'
                        ? 'bg-[#22C55E]'
                        : passwordEval.strength === 'Medium'
                        ? 'bg-amber-500'
                        : 'bg-warm-200'
                    }`}
                  />
                  <div
                    className={`rounded-full transition-colors ${
                      passwordEval.strength === 'Strong' ? 'bg-[#22C55E]' : 'bg-warm-200'
                    }`}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-[11px]">
                  <span
                    className={`inline-flex items-center gap-1 ${
                      passwordEval.hasMinLength ? 'text-emerald-700 font-semibold' : 'text-charcoal-500'
                    }`}
                  >
                    <Check className={`w-3 h-3 ${passwordEval.hasMinLength ? 'text-[#22C55E]' : 'text-warm-400'}`} />
                    6+ chars
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 ${
                      passwordEval.hasUppercase ? 'text-emerald-700 font-semibold' : 'text-charcoal-500'
                    }`}
                  >
                    <Check className={`w-3 h-3 ${passwordEval.hasUppercase ? 'text-[#22C55E]' : 'text-warm-400'}`} />
                    1 capital (A-Z)
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 ${
                      passwordEval.hasSpecial ? 'text-emerald-700 font-semibold' : 'text-charcoal-500'
                    }`}
                  >
                    <Check className={`w-3 h-3 ${passwordEval.hasSpecial ? 'text-[#22C55E]' : 'text-warm-400'}`} />
                    1 special (!@#$)
                  </span>
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-charcoal-700 uppercase tracking-wider mb-1.5">
              Confirm Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-charcoal-700 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-11 pr-4 py-3 bg-warm-50 border border-warm-200 rounded-xl text-sm text-[#14171B] focus:outline-none focus:ring-2 focus:ring-[#FF5A1F]/30 focus:border-[#FF5A1F] transition-all"
              />
            </div>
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
              <span>Submitting Registration...</span>
            ) : (
              <>
                <span>Register as {ROLE_META[selectedRole].shortLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
        )}

        <div className="text-center text-xs text-charcoal-700 space-y-2 pt-2 border-t border-warm-100">
          <p>
            Applying as a verified restaurant partner?{' '}
            <Link to="/restaurant/apply" className="text-[#FF5A1F] font-bold hover:underline">
              Submit Full Restaurant Onboarding Application
            </Link>
            {' · '}
            <Link to="/restaurant/application-status" className="text-[#FF5A1F] font-bold hover:underline">
              Track Status
            </Link>
          </p>
          <p>
            Already have an account?{' '}
            <Link to="/login" className="text-[#FF5A1F] font-bold hover:underline">
              Sign In
            </Link>
          </p>

          <div className="flex items-center justify-center gap-1 text-[11px] text-charcoal-600 pt-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[#22C55E]" />
            <span>BCrypt Password Hashing &amp; Approval Workflow</span>
          </div>
        </div>
      </div>
    </div>
  );
};
