import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Menu,
  X,
  Search,
  User,
  LogOut,
  ChevronRight,
  Volume2,
  VolumeX,
  Flame,
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth, ROLE_META } from '../../context/AuthContext';
import { useAudio } from '../../context/AudioContext';
import { QuickBiteLogo } from './QuickBiteLogo';
import { NotificationBell } from './NotificationBell';
import { UserRole } from '../../types/api';

const ROLE_NAV_LINKS: Record<UserRole, { to: string; label: string }[]> = {
  CUSTOMER: [
    { to: '/customer/dashboard', label: 'Dashboard' },
    { to: '/customer/restaurants', label: 'Restaurants' },
    { to: '/customer/orders', label: 'My Orders' },
    { to: '/customer/profile', label: 'Profile' },
  ],
  RESTAURANT: [
    { to: '/restaurant/dashboard', label: 'Dashboard' },
    { to: '/restaurant/orders', label: 'Orders' },
    { to: '/restaurant/menu', label: 'Menu' },
    { to: '/restaurant/analytics', label: 'Analytics' },
    { to: '/restaurant/profile', label: 'Profile' },
  ],
  DELIVERY_PARTNER: [
    { to: '/delivery/dashboard', label: 'Dashboard' },
    { to: '/delivery/assignments', label: 'Assignments' },
    { to: '/delivery/history', label: 'History' },
    { to: '/delivery/earnings', label: 'Earnings' },
    { to: '/delivery/profile', label: 'Profile' },
  ],
  ADMIN: [
    { to: '/admin/dashboard', label: 'Overview' },
    { to: '/admin/applications', label: 'Applications' },
    { to: '/admin/users', label: 'Users' },
    { to: '/admin/restaurants', label: 'Restaurants' },
    { to: '/admin/delivery-partners', label: 'Riders' },
    { to: '/admin/orders', label: 'Orders' },
    { to: '/admin/transactions', label: 'Payments' },
    { to: '/admin/reports', label: 'Reports' },
    { to: '/admin/profile', label: 'Profile' },
  ],
};

function getProfileRoute(role?: UserRole | null): string {
  if (!role) return '/login';
  return {
    CUSTOMER: '/customer/profile',
    RESTAURANT: '/restaurant/profile',
    DELIVERY_PARTNER: '/delivery/profile',
    ADMIN: '/admin/profile',
  }[role];
}

export const Navbar: React.FC = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { itemCount, setIsCartOpen } = useCart();
  const { user, role, isAuthenticated, logout } = useAuth();
  const { isSoundEnabled, isAmbientPlaying, toggleSound, toggleAmbient } = useAudio();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 30);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const isHome = location.pathname === '/';
  const roleLinks = isAuthenticated && role ? ROLE_NAV_LINKS[role] : null;
  const profileRoute = getProfileRoute(role);

  const linkColor = (isActive: boolean) =>
    isActive
      ? 'text-[#FF5A1F]'
      : isScrolled
      ? 'text-charcoal-700'
      : isHome
      ? 'text-warm-100'
      : 'text-charcoal-700';

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
        isScrolled
          ? 'bg-white/95 backdrop-blur-md shadow-sm border-b border-warm-200/80 py-3 text-[#14171B]'
          : isHome
          ? 'bg-gradient-to-b from-charcoal-950/80 via-charcoal-950/40 to-transparent py-5 text-white'
          : 'bg-[#FAF8F5]/95 backdrop-blur-sm border-b border-warm-200 py-4 text-[#14171B]'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4">
          {/* Logo */}
          <Link to="/" className="flex items-center shrink-0" aria-label="QuickBite Home">
            <QuickBiteLogo
              theme={isScrolled ? 'light' : isHome ? 'dark' : 'light'}
              size="md"
              showHelmetGlow={true}
            />
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-4 lg:gap-5 flex-wrap">
            {roleLinks ? (
              roleLinks.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`text-xs lg:text-sm font-semibold transition-colors hover:text-[#FF5A1F] whitespace-nowrap ${linkColor(
                    location.pathname === item.to
                  )}`}
                >
                  {item.label}
                </Link>
              ))
            ) : (
              <>
                <Link to="/" className={`text-sm font-semibold transition-colors hover:text-[#FF5A1F] ${linkColor(location.pathname === '/')}`}>
                  Home
                </Link>
                <Link to="/explore" className={`text-sm font-semibold transition-colors hover:text-[#FF5A1F] ${linkColor(location.pathname === '/explore')}`}>
                  Explore
                </Link>
                <a
                  href="#how-it-works"
                  onClick={(e) => {
                    if (location.pathname !== '/') {
                      e.preventDefault();
                      navigate('/#how-it-works');
                    }
                  }}
                  className={`text-sm font-semibold transition-colors hover:text-[#FF5A1F] ${linkColor(false)}`}
                >
                  How It Works
                </a>
                <Link
                  to="/restaurant/dashboard"
                  className={`text-sm font-semibold transition-colors hover:text-[#FF5A1F] ${linkColor(
                    location.pathname.startsWith('/restaurant')
                  )}`}
                >
                  For Restaurants
                </Link>
              </>
            )}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              onClick={toggleAmbient}
              title={isAmbientPlaying ? 'Kitchen Ambience: Playing' : 'Kitchen Ambience: Off'}
              className={`hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all border ${
                isAmbientPlaying
                  ? 'bg-[#FF5A1F] text-white border-tangerine-600 shadow-glow-tangerine animate-pulse'
                  : isScrolled
                  ? 'bg-warm-100 text-charcoal-700 border-warm-200 hover:bg-warm-200'
                  : isHome
                  ? 'bg-white/10 text-warm-200 border-white/20 hover:bg-white/20'
                  : 'bg-warm-100 text-charcoal-700 border-warm-200 hover:bg-warm-200'
              }`}
            >
              <Flame className="w-3.5 h-3.5 text-amber-400" />
              <span>{isAmbientPlaying ? 'Sizzle: ON' : 'Sizzle'}</span>
            </button>

            <button
              onClick={toggleSound}
              title={isSoundEnabled ? 'Sound Effects: ON' : 'Sound Effects: MUTED'}
              className={`p-2 rounded-full transition-all ${
                isSoundEnabled
                  ? isScrolled
                    ? 'text-tangerine-600 bg-tangerine-50 hover:bg-tangerine-100'
                    : isHome
                    ? 'text-tangerine-400 bg-white/10 hover:bg-white/20'
                    : 'text-tangerine-600 bg-tangerine-50 hover:bg-tangerine-100'
                  : isScrolled
                  ? 'text-charcoal-700 hover:bg-warm-100'
                  : isHome
                  ? 'text-warm-400 hover:bg-white/10'
                  : 'text-charcoal-700 hover:bg-warm-100'
              }`}
            >
              {isSoundEnabled ? <Volume2 className="w-4 h-4 text-[#FF5A1F]" /> : <VolumeX className="w-4 h-4" />}
            </button>

            {(!isAuthenticated || role === 'CUSTOMER') && (
              <>
                <Link
                  to={isAuthenticated ? '/customer/restaurants' : '/explore'}
                  className={`p-2 rounded-full transition-colors ${linkColor(false)} hover:bg-warm-100/20`}
                  title="Search food & restaurants"
                  aria-label="Search"
                >
                  <Search className="w-4 h-4" />
                </Link>

                <button
                  onClick={() => setIsCartOpen(true)}
                  className="relative p-2 rounded-full bg-tangerine-500/10 text-[#FF5A1F] hover:bg-[#FF5A1F] hover:text-white transition-all cursor-pointer"
                  aria-label="View Cart"
                >
                  <ShoppingBag className="w-4 h-4" />
                  {itemCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-[#FF5A1F] text-white text-[11px] font-bold rounded-full flex items-center justify-center shadow-md">
                      {itemCount}
                    </span>
                  )}
                </button>
              </>
            )}

            <NotificationBell
              buttonClassName={
                isScrolled
                  ? 'text-charcoal-700 hover:bg-warm-100'
                  : isHome
                  ? 'text-warm-100 hover:bg-white/10'
                  : 'text-charcoal-700 hover:bg-warm-100'
              }
            />

            {isAuthenticated && user ? (
              <div className="flex items-center gap-1.5">
                <Link
                  to={profileRoute}
                  title="Open my profile"
                  className={`hidden sm:flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                    isScrolled
                      ? 'bg-warm-100 text-[#14171B] hover:bg-warm-200'
                      : isHome
                      ? 'bg-white/15 text-white hover:bg-white/25'
                      : 'bg-warm-100 text-[#14171B] hover:bg-warm-200'
                  }`}
                >
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.fullName || user.email}
                      className="w-6 h-6 rounded-full object-cover"
                    />
                  ) : (
                    <span className="w-6 h-6 rounded-full bg-[#FF5A1F] text-white flex items-center justify-center text-[10px] font-bold">
                      <User className="w-3.5 h-3.5" />
                    </span>
                  )}
                  <span className="max-w-[90px] truncate">{user.fullName || user.email.split('@')[0]}</span>
                  {role && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#FF5A1F] text-white text-[10px] font-bold uppercase">
                      {ROLE_META[role].shortLabel}
                    </span>
                  )}
                </Link>
                <button
                  onClick={() => {
                    logout();
                    navigate('/login');
                  }}
                  title="Logout"
                  className={`p-2 rounded-full transition-colors cursor-pointer ${
                    isScrolled
                      ? 'text-charcoal-700 hover:text-rose-600'
                      : isHome
                      ? 'text-warm-200 hover:text-rose-400'
                      : 'text-charcoal-700 hover:text-rose-600'
                  }`}
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link to="/login" className={`px-3.5 py-1.5 text-xs font-semibold rounded-full ${linkColor(false)}`}>
                  Log In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-1.5 bg-[#FF5A1F] hover:bg-tangerine-600 text-white text-xs font-semibold rounded-full shadow-sm transition-all"
                >
                  Sign Up
                </Link>
              </div>
            )}

            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className={`md:hidden p-2 rounded-xl transition-colors cursor-pointer ${
                isScrolled ? 'text-charcoal-800' : isHome ? 'text-white' : 'text-charcoal-800'
              }`}
              aria-label="Toggle navigation menu"
            >
              {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {isMobileMenuOpen && (
          <div className="md:hidden mt-3 pt-3 pb-4 border-t border-warm-200/40 bg-white/98 backdrop-blur-lg rounded-2xl shadow-xl p-4 text-[#14171B] space-y-2">
            {(roleLinks || [
              { to: '/', label: 'Home' },
              { to: '/explore', label: 'Explore' },
              { to: '/restaurant/dashboard', label: 'For Restaurants' },
            ]).map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setIsMobileMenuOpen(false)}
                className={`flex items-center justify-between py-2 text-sm font-semibold border-b border-warm-100 ${
                  location.pathname === item.to ? 'text-[#FF5A1F]' : ''
                }`}
              >
                <span>{item.label}</span>
                <ChevronRight className="w-4 h-4 text-charcoal-400" />
              </Link>
            ))}

            <div className="pt-2 flex gap-2">
              {!isAuthenticated ? (
                <>
                  <Link
                    to="/login"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex-1 text-center py-2 text-xs font-semibold border border-warm-300 rounded-xl"
                  >
                    Log In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex-1 text-center py-2 text-xs font-semibold bg-[#FF5A1F] text-white rounded-xl"
                  >
                    Sign Up
                  </Link>
                </>
              ) : (
                <button
                  onClick={() => {
                    logout();
                    setIsMobileMenuOpen(false);
                    navigate('/login');
                  }}
                  className="w-full text-center py-2 text-xs font-semibold text-rose-600 border border-rose-200 rounded-xl"
                >
                  Log Out
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
