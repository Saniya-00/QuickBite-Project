import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { onboardingService } from '../services/onboardingService';
import { ActivationVerifyResponse } from '../types/api';
import { QuickBiteLogo } from '../components/common/QuickBiteLogo';

function evaluatePassword(password: string) {
  const hasMinLength = password.length >= 6;
  const hasUppercase = /[A-Z]/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);
  const isValid = hasMinLength && hasUppercase && hasSpecial;
  let strength: 'Weak' | 'Medium' | 'Strong' = 'Weak';
  if (isValid && password.length >= 8 && /[a-z]/.test(password) && /[0-9]/.test(password)) {
    strength = 'Strong';
  } else if (hasMinLength && [hasMinLength, hasUppercase, hasSpecial].filter(Boolean).length >= 2) {
    strength = 'Medium';
  }
  return { hasMinLength, hasUppercase, hasSpecial, isValid, strength };
}

export const RestaurantActivatePage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialToken = searchParams.get('token') || '';

  const [token, setToken] = useState(initialToken);
  const [verifiedInfo, setVerifiedInfo] = useState<ActivationVerifyResponse | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(Boolean(initialToken));

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isActivating, setIsActivating] = useState(false);
  const [activatedResult, setActivatedResult] = useState<{
    message: string;
    applicationCode: string;
    email: string;
    restaurantId: number;
  } | null>(null);

  const passwordEval = evaluatePassword(password);

  const verify = async (rawToken: string) => {
    setIsVerifying(true);
    setVerifyError(null);
    try {
      const info = await onboardingService.verifyActivationToken(rawToken);
      setVerifiedInfo(info);
      setEmail(info.email);
    } catch (err: unknown) {
      setVerifiedInfo(null);
      setVerifyError((err as Error)?.message || 'Invalid or expired activation link.');
    } finally {
      setIsVerifying(false);
    }
  };

  useEffect(() => {
    if (initialToken) {
      verify(initialToken);
    }
  }, [initialToken]);

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!passwordEval.isValid) {
      setSubmitError('Password must be at least 6 characters with 1 uppercase letter and 1 symbol.');
      return;
    }
    if (password !== confirmPassword) {
      setSubmitError('Passwords do not match.');
      return;
    }

    setIsActivating(true);
    try {
      const res = await onboardingService.activateAccount({
        token: token.trim(),
        email: email.trim(),
        password,
      });
      setActivatedResult(res);
    } catch (err: unknown) {
      setSubmitError((err as Error)?.message || 'Account activation failed.');
    } finally {
      setIsActivating(false);
    }
  };

  return (
    <div className="pt-28 pb-20 min-h-screen bg-[#FAF8F5] flex items-center justify-center px-4">
      <div className="max-w-lg w-full bg-white rounded-4xl p-8 sm:p-10 border border-warm-200 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <QuickBiteLogo size="lg" theme="light" showHelmetGlow={true} />
          </div>
          <h1 className="text-2xl font-black font-editorial text-[#14171B]">
            Activate Restaurant Account
          </h1>
          <p className="text-xs text-charcoal-600">
            Verify your approved restaurant email and choose a password to enable RESTAURANT access.
          </p>
        </div>

        {activatedResult ? (
          <div className="p-6 rounded-3xl bg-emerald-50 border border-emerald-200 text-center space-y-4">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <h2 className="text-xl font-black text-[#14171B]">Account Activated!</h2>
            <p className="text-xs text-charcoal-700">
              Your restaurant account (<strong>{activatedResult.email}</strong>, Restaurant ID #{activatedResult.restaurantId}) is now <strong>ACTIVE</strong> with the <strong>RESTAURANT</strong> role.
            </p>
            <Link
              to="/login"
              className="inline-flex items-center justify-center px-6 py-3 rounded-2xl bg-[#FF5A1F] text-white font-bold text-sm"
            >
              Sign In to Restaurant Dashboard
            </Link>
          </div>
        ) : isVerifying ? (
          <div className="py-10 text-center text-sm text-charcoal-600">
            Verifying single-use activation token...
          </div>
        ) : !verifiedInfo ? (
          <div className="space-y-4">
            {verifyError && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{verifyError}</span>
              </div>
            )}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-charcoal-700 uppercase tracking-wider">
                Activation Token
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Paste single-use token from approval email"
                  className="flex-1 px-4 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={() => verify(token)}
                  className="px-4 py-2.5 bg-[#FF5A1F] text-white font-bold rounded-xl text-xs cursor-pointer"
                >
                  Verify
                </button>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleActivate} className="space-y-4">
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 space-y-1">
              <div className="flex items-center gap-1.5 font-bold">
                <KeyRound className="w-4 h-4 text-emerald-600" />
                Verified Approval: {verifiedInfo.restaurantName} ({verifiedInfo.applicationCode})
              </div>
              <div className="text-emerald-800">
                Token expires {new Date(verifiedInfo.expiresAt).toLocaleString()}
              </div>
            </div>

            {submitError && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-charcoal-700 uppercase tracking-wider mb-1.5">
                Confirm Registered Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-charcoal-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-charcoal-700 uppercase tracking-wider mb-1.5">
                Create Account Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-charcoal-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className="w-full pl-10 pr-11 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-charcoal-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {password && (
                <div className="mt-2 space-y-1.5 text-[11px]">
                  <div className="flex items-center justify-between font-bold">
                    <span className="text-charcoal-600">Strength:</span>
                    <span
                      className={
                        passwordEval.strength === 'Strong'
                          ? 'text-emerald-600'
                          : passwordEval.strength === 'Medium'
                          ? 'text-amber-600'
                          : 'text-rose-600'
                      }
                    >
                      {passwordEval.strength}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-3 text-charcoal-600">
                    <span className={`inline-flex items-center gap-1 ${passwordEval.hasMinLength ? 'text-emerald-700' : ''}`}>
                      <Check className="w-3 h-3" /> 6+ chars
                    </span>
                    <span className={`inline-flex items-center gap-1 ${passwordEval.hasUppercase ? 'text-emerald-700' : ''}`}>
                      <Check className="w-3 h-3" /> 1 Uppercase
                    </span>
                    <span className={`inline-flex items-center gap-1 ${passwordEval.hasSpecial ? 'text-emerald-700' : ''}`}>
                      <Check className="w-3 h-3" /> 1 Symbol
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-charcoal-700 uppercase tracking-wider mb-1.5">
                Confirm Password
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full px-4 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={isActivating}
              className="w-full py-3.5 bg-[#FF5A1F] hover:bg-tangerine-600 disabled:opacity-60 text-white font-bold rounded-2xl text-sm shadow-glow-tangerine cursor-pointer"
            >
              {isActivating ? 'Activating Account...' : 'Activate Restaurant Account'}
            </button>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-charcoal-600 pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Single-use encrypted activation · Token expires after use</span>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

