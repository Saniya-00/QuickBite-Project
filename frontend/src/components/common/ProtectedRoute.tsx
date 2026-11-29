import React from 'react';
import { Navigate, Link, useLocation } from 'react-router-dom';
import { ShieldAlert, ArrowRight, Home } from 'lucide-react';
import { useAuth, getDefaultRouteForRole, ROLE_META } from '../../context/AuthContext';
import { UserRole } from '../../types/api';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

export const ForbiddenView: React.FC<{ requiredRoles?: UserRole[] }> = ({ requiredRoles }) => {
  const { user, role } = useAuth();
  const effectiveRole: UserRole = role || user?.role || 'CUSTOMER';
  const portalRoute = user ? getDefaultRouteForRole(effectiveRole) : '/login';

  return (
    <div className="pt-32 pb-20 min-h-screen bg-[#FAF8F5] flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white rounded-4xl p-8 border border-warm-200 shadow-card text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <div className="text-xs font-mono font-bold uppercase tracking-widest text-rose-600">
            HTTP 403 · Access Forbidden
          </div>
          {user && (
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-warm-100 text-charcoal-700">
              Verified JWT Role: {ROLE_META[effectiveRole].label}
            </span>
          )}
          <h1 className="text-2xl font-black font-editorial text-[#14171B]">
            Role Permission Required
          </h1>
          <p className="text-sm text-charcoal-700">
            {requiredRoles && requiredRoles.length > 0
              ? `This dashboard is restricted to ${requiredRoles.map((r) => ROLE_META[r].shortLabel).join(' / ')} accounts.`
              : 'You do not have permission to access this route.'}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-1">
          <Link
            to={portalRoute}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#FF5A1F] hover:bg-tangerine-600 text-white text-sm font-bold rounded-2xl shadow-glow-tangerine transition-all"
          >
            <span>My {user ? ROLE_META[effectiveRole].shortLabel : 'Account'} Portal</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-warm-100 hover:bg-warm-200 text-[#14171B] text-sm font-bold rounded-2xl transition-all"
          >
            <Home className="w-4 h-4" />
            <span>Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { isAuthenticated, isInitializing, user, role } = useAuth();
  const location = useLocation();

  if (isInitializing) {
    return (
      <div className="pt-32 pb-20 min-h-screen bg-[#FAF8F5] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-[#FF5A1F] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-semibold text-charcoal-700">Verifying session with Auth Service...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const effectiveRole: UserRole = role || user.role || 'CUSTOMER';
  if (allowedRoles && !allowedRoles.includes(effectiveRole)) {
    return <ForbiddenView requiredRoles={allowedRoles} />;
  }

  return <>{children}</>;
};
