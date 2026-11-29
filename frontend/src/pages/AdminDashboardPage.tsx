import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Shield,
  Users,
  UtensilsCrossed,
  ShoppingBag,
  RefreshCw,
  DollarSign,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Bike,
  CreditCard,
  BarChart3,
  Trash2,
} from 'lucide-react';
import { authService } from '../services/authService';
import { restaurantService } from '../services/restaurantService';
import { onboardingService } from '../services/onboardingService';
import { orderService } from '../services/orderService';
import { paymentService } from '../services/paymentService';
import {
  ApprovalStatus,
  EnrichedRestaurant,
  OrderResponse,
  PaymentResponse,
  UserResponse,
  UserRole,
} from '../types/api';
import { ROLE_META } from '../context/AuthContext';
import { formatCurrency, getOrderStatusDetails } from '../utils/formatters';

const ROLE_BADGE_CLASS: Record<UserRole, string> = {
  CUSTOMER: 'bg-sky-50 text-sky-700 border-sky-200',
  RESTAURANT: 'bg-amber-50 text-amber-700 border-amber-200',
  DELIVERY_PARTNER: 'bg-violet-50 text-violet-700 border-violet-200',
  ADMIN: 'bg-rose-50 text-rose-700 border-rose-200',
};

const APPROVAL_BADGE_CLASS: Record<ApprovalStatus, string> = {
  APPROVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const AdminDashboardPage: React.FC = () => {
  const location = useLocation();
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [restaurants, setRestaurants] = useState<EnrichedRestaurant[]>([]);
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isActing, setIsActing] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [removingRestaurant, setRemovingRestaurant] = useState<EnrichedRestaurant | null>(null);
  const [removeReason, setRemoveReason] = useState('');
  const [showAddRider, setShowAddRider] = useState(false);
  const [riderForm, setRiderForm] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    vehicleInfo: '',
    serviceZone: '',
  });

  const activeSection:
    | 'dashboard'
    | 'users'
    | 'restaurants'
    | 'delivery-partners'
    | 'orders'
    | 'transactions'
    | 'reports' = location.pathname.endsWith('/users')
    ? 'users'
    : location.pathname.endsWith('/restaurants')
    ? 'restaurants'
    : location.pathname.endsWith('/delivery-partners')
    ? 'delivery-partners'
    : location.pathname.endsWith('/orders')
    ? 'orders'
    : location.pathname.endsWith('/transactions')
    ? 'transactions'
    : location.pathname.endsWith('/reports')
    ? 'reports'
    : 'dashboard';

  const notify = (type: 'success' | 'error', message: string) => {
    setBanner({ type, message });
    setTimeout(() => setBanner(null), 3500);
  };

  const loadPlatformData = async () => {
    setIsLoading(true);
    try {
      const [userList, restaurantList, orderList, paymentList] = await Promise.all([
        authService.listUsers(),
        restaurantService.listRestaurants(),
        orderService.listOrders(),
        paymentService.listPayments().catch(() => []),
      ]);
      setUsers(userList);
      setRestaurants(restaurantList);
      setOrders([...orderList].sort((a, b) => b.orderId - a.orderId));
      setPayments([...paymentList].sort((a, b) => b.paymentId - a.paymentId));
    } catch (err: unknown) {
      notify('error', (err as Error)?.message || 'Failed to load admin console data.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPlatformData();
  }, []);

  const handlePartnerApproval = async (partner: UserResponse, status: 'APPROVED' | 'REJECTED') => {
    setIsActing(true);
    try {
      let restaurantId = partner.restaurantId;
      if (status === 'APPROVED' && partner.role === 'RESTAURANT' && !restaurantId) {
        const createdRest = await restaurantService.createRestaurant({
          name: partner.businessName || `${partner.email.split('@')[0]} Kitchen`,
          location: partner.businessAddress || 'City Center',
        });
        restaurantId = createdRest.restaurantId;
      }
      await authService.updateUserApproval(partner.userId, { approvalStatus: status, restaurantId });
      notify('success', `${partner.email} marked ${status}.`);
      await loadPlatformData();
    } catch (err: unknown) {
      notify('error', (err as Error)?.message || 'Failed to update approval status.');
    } finally {
      setIsActing(false);
    }
  };

  const handleConfirmRemoveRestaurant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!removingRestaurant) return;
    if (removeReason.trim().length < 5) {
      notify('error', 'Please provide a removal reason of at least 5 characters.');
      return;
    }
    setIsActing(true);
    try {
      const res = await onboardingService.removeRestaurant(removingRestaurant.restaurantId, removeReason.trim());
      setRemovingRestaurant(null);
      setRemoveReason('');
      notify(
        'success',
        `"${res.restaurantName}" removed. Email notice: ${res.emailDeliveryStatus || 'recorded'}.`,
      );
      await loadPlatformData();
    } catch (err: unknown) {
      notify('error', (err as Error)?.message || 'Failed to remove restaurant.');
    } finally {
      setIsActing(false);
    }
  };

  const handleAddDeliveryRider = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsActing(true);
    try {
      const created = await authService.createDeliveryPartner({
        fullName: riderForm.fullName.trim(),
        email: riderForm.email.trim(),
        password: riderForm.password,
        phone: riderForm.phone.trim() || undefined,
        vehicleInfo: riderForm.vehicleInfo.trim(),
        serviceZone: riderForm.serviceZone.trim() || undefined,
      });
      setShowAddRider(false);
      setRiderForm({ fullName: '', email: '', password: '', phone: '', vehicleInfo: '', serviceZone: '' });
      notify('success', `Delivery rider ${created.fullName} (${created.email}) created and ready to log in.`);
      await loadPlatformData();
    } catch (err: unknown) {
      notify('error', (err as Error)?.message || 'Failed to create delivery rider.');
    } finally {
      setIsActing(false);
    }
  };

  const customers = users.filter((u) => u.role === 'CUSTOMER');
  const restaurantOwners = users.filter((u) => u.role === 'RESTAURANT');
  const deliveryPartners = users.filter((u) => u.role === 'DELIVERY_PARTNER');
  const pendingPartners = users.filter((u) => u.approvalStatus === 'PENDING');
  const totalRevenue = payments.reduce((acc, p) => acc + Number(p.amount || 0), 0);

  return (
    <div className="pt-28 pb-20 min-h-screen bg-[#FAF8F5]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-rose-700 bg-rose-50 px-3 py-1 rounded-full border border-rose-200 inline-flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" />
              <span>Enterprise Admin Console</span>
            </span>
            <h1 className="text-3xl sm:text-4xl font-black font-editorial text-[#14171B] mt-2">
              QuickBite Platform Operations
            </h1>
            <p className="text-xs sm:text-sm text-charcoal-700">
              Approve partners, monitor accounts, inspect orders &amp; transactions across all microservices.
            </p>
          </div>

          <button
            onClick={loadPlatformData}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-warm-200 rounded-2xl text-xs font-bold text-[#14171B] hover:bg-warm-100 cursor-pointer self-start"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh Data</span>
          </button>
        </div>

        {/* Sub-Navigation */}
        <div className="flex flex-wrap gap-2">
          {[
            { path: '/admin/dashboard', label: 'Overview', key: 'dashboard' },
            { path: '/admin/applications', label: 'Restaurant Applications', key: 'applications' },
            { path: '/admin/users', label: `Customers (${customers.length})`, key: 'users' },
            { path: '/admin/restaurants', label: `Restaurants (${restaurants.length})`, key: 'restaurants' },
            { path: '/admin/delivery-partners', label: `Delivery Partners (${deliveryPartners.length})`, key: 'delivery-partners' },
            { path: '/admin/orders', label: `Orders (${orders.length})`, key: 'orders' },
            { path: '/admin/transactions', label: `Transactions (${payments.length})`, key: 'transactions' },
            { path: '/admin/reports', label: 'Reports', key: 'reports' },
            { path: '/admin/profile', label: 'Profile', key: 'profile' },
          ].map((tab) => (
            <Link
              key={tab.path}
              to={tab.path}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                activeSection === tab.key
                  ? 'bg-[#14171B] text-white'
                  : 'bg-white text-[#14171B] border border-warm-200 hover:bg-warm-100'
              }`}
            >
              {tab.label}
            </Link>
          ))}
        </div>

        {banner && (
          <div
            className={`p-4 rounded-2xl border text-xs font-semibold flex items-center gap-2 ${
              banner.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {banner.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{banner.message}</span>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white p-5 rounded-3xl border border-warm-200 shadow-card">
            <div className="flex items-center justify-between text-charcoal-600 text-xs font-bold uppercase">
              <span>Users</span>
              <Users className="w-4 h-4 text-sky-600" />
            </div>
            <div className="text-3xl font-black text-[#14171B] mt-2">{users.length}</div>
          </div>
          <div className="bg-white p-5 rounded-3xl border border-warm-200 shadow-card">
            <div className="flex items-center justify-between text-charcoal-600 text-xs font-bold uppercase">
              <span>Pending</span>
              <Shield className="w-4 h-4 text-amber-600" />
            </div>
            <div className="text-3xl font-black text-amber-600 mt-2">{pendingPartners.length}</div>
          </div>
          <div className="bg-white p-5 rounded-3xl border border-warm-200 shadow-card">
            <div className="flex items-center justify-between text-charcoal-600 text-xs font-bold uppercase">
              <span>Restaurants</span>
              <UtensilsCrossed className="w-4 h-4 text-[#FF5A1F]" />
            </div>
            <div className="text-3xl font-black text-[#14171B] mt-2">{restaurants.length}</div>
          </div>
          <div className="bg-white p-5 rounded-3xl border border-warm-200 shadow-card">
            <div className="flex items-center justify-between text-charcoal-600 text-xs font-bold uppercase">
              <span>Orders</span>
              <ShoppingBag className="w-4 h-4 text-[#FF5A1F]" />
            </div>
            <div className="text-3xl font-black text-[#14171B] mt-2">{orders.length}</div>
          </div>
          <div className="bg-white p-5 rounded-3xl border border-warm-200 shadow-card">
            <div className="flex items-center justify-between text-charcoal-600 text-xs font-bold uppercase">
              <span>Volume</span>
              <DollarSign className="w-4 h-4 text-[#22C55E]" />
            </div>
            <div className="text-3xl font-black text-[#22C55E] mt-2">{formatCurrency(totalRevenue)}</div>
          </div>
        </div>

        {/* Pending Partner Approvals Queue */}
        {(activeSection === 'dashboard' || activeSection === 'restaurants' || activeSection === 'delivery-partners') &&
          pendingPartners.length > 0 && (
            <div className="bg-white rounded-3xl p-6 border-2 border-amber-300 shadow-card space-y-4">
              <h2 className="text-lg font-bold text-[#14171B]">Pending Partner Approvals ({pendingPartners.length})</h2>
              <div className="divide-y divide-warm-100">
                {pendingPartners.map((p) => (
                  <div key={p.userId} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="font-bold text-[#14171B] flex items-center gap-2">
                        <span>{p.email}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${ROLE_BADGE_CLASS[p.role]}`}>
                          {ROLE_META[p.role].shortLabel}
                        </span>
                      </div>
                      <div className="text-charcoal-600 mt-0.5">
                        {p.businessName ? `${p.businessName} · ${p.businessAddress}` : p.vehicleInfo || p.fullName}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handlePartnerApproval(p, 'APPROVED')}
                        disabled={isActing}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#22C55E] text-white font-bold rounded-xl cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                      <button
                        onClick={() => handlePartnerApproval(p, 'REJECTED')}
                        disabled={isActing}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-rose-50 text-rose-700 font-bold rounded-xl cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        {/* Section Content */}
        {(activeSection === 'dashboard' || activeSection === 'users') && (
          <div className="bg-white rounded-3xl p-6 border border-warm-200 shadow-card space-y-3">
            <h2 className="text-lg font-bold text-[#14171B]">
              {activeSection === 'users' ? 'Customer Accounts' : 'All Registered Accounts'}
            </h2>
            <div className="divide-y divide-warm-100">
              {(activeSection === 'users' ? customers : users).map((u) => (
                <div key={u.userId} className="py-3 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold text-[#14171B]">
                      {u.fullName ? `${u.fullName} (${u.email})` : u.email}
                    </div>
                    <div className="text-charcoal-600 font-mono">
                      User #{u.userId} {u.address ? `· ${u.address}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {u.approvalStatus && (
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${APPROVAL_BADGE_CLASS[u.approvalStatus]}`}>
                        {u.approvalStatus}
                      </span>
                    )}
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${ROLE_BADGE_CLASS[u.role]}`}>
                      {ROLE_META[u.role].shortLabel}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeSection === 'restaurants' && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl p-6 border border-warm-200 shadow-card space-y-3">
              <h2 className="text-lg font-bold text-[#14171B]">Restaurant Partner Accounts</h2>
              <div className="divide-y divide-warm-100">
                {restaurantOwners.map((r) => (
                  <div key={r.userId} className="py-3 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-[#14171B]">{r.businessName || r.email}</div>
                      <div className="text-charcoal-600">{r.email} · Linked Restaurant ID: {r.restaurantId || 'Unassigned'}</div>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${APPROVAL_BADGE_CLASS[r.approvalStatus || 'APPROVED']}`}>
                      {r.approvalStatus || 'APPROVED'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {restaurants.map((r) => (
                <div key={r.restaurantId} className="bg-white rounded-3xl p-5 border border-warm-200 shadow-card flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-[11px] font-mono text-charcoal-600">
                      Restaurant #{r.restaurantId} · Owner User #{r.ownerUserId || 'Seeded'}
                    </div>
                    <h3 className="text-base font-bold text-[#14171B]">{r.name}</h3>
                    <p className="text-xs text-charcoal-600">{r.location}</p>
                  </div>
                  <div className="pt-2 border-t border-warm-100 flex justify-end">
                    <button
                      type="button"
                      disabled={isActing}
                      onClick={() => {
                        setRemovingRestaurant(r);
                        setRemoveReason('');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-700 text-xs font-bold transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove Restaurant</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {removingRestaurant && (
              <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
                <form
                  onSubmit={handleConfirmRemoveRestaurant}
                  className="bg-white rounded-3xl max-w-md w-full p-6 border border-warm-200 shadow-2xl space-y-4"
                >
                  <div className="space-y-1">
                    <h3 className="text-lg font-black text-[#14171B]">
                      Remove &ldquo;{removingRestaurant.name}&rdquo;?
                    </h3>
                    <p className="text-xs text-charcoal-600">
                      This will remove the restaurant from QuickBite, deactivate the partner account, and send an email notice informing them they have been removed.
                    </p>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-charcoal-700 uppercase tracking-wider mb-1">
                      Removal Reason *
                    </label>
                    <textarea
                      required
                      minLength={5}
                      rows={3}
                      value={removeReason}
                      onChange={(e) => setRemoveReason(e.target.value)}
                      placeholder="Specify reason for ending partnership..."
                      className="w-full px-3 py-2 rounded-xl border border-warm-300 text-xs bg-warm-50"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setRemovingRestaurant(null)}
                      className="px-4 py-2 rounded-xl border border-warm-200 text-xs font-bold text-charcoal-700 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isActing}
                      className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                    >
                      {isActing ? 'Removing...' : 'Confirm Remove & Notify'}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}

        {activeSection === 'delivery-partners' && (
          <div className="bg-white rounded-3xl p-6 border border-warm-200 shadow-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-[#14171B] flex items-center gap-2">
                <Bike className="w-5 h-5 text-[#FF5A1F]" />
                <span>Delivery Partner Fleet ({deliveryPartners.length})</span>
              </h2>
              <button
                type="button"
                onClick={() => setShowAddRider((prev) => !prev)}
                className="px-4 py-2 rounded-xl bg-[#FF5A1F] hover:bg-tangerine-600 text-white text-xs font-bold cursor-pointer"
              >
                {showAddRider ? 'Close Form' : '+ Add Delivery Rider'}
              </button>
            </div>

            {showAddRider && (
              <form
                onSubmit={handleAddDeliveryRider}
                className="p-5 rounded-2xl bg-warm-50 border border-warm-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs"
              >
                <input
                  type="text"
                  required
                  placeholder="Rider Full Name *"
                  value={riderForm.fullName}
                  onChange={(e) => setRiderForm({ ...riderForm, fullName: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-warm-300 bg-white"
                />
                <input
                  type="email"
                  required
                  placeholder="Rider Login Email *"
                  value={riderForm.email}
                  onChange={(e) => setRiderForm({ ...riderForm, email: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-warm-300 bg-white"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Login Password (min 6 chars) *"
                  value={riderForm.password}
                  onChange={(e) => setRiderForm({ ...riderForm, password: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-warm-300 bg-white"
                />
                <input
                  type="text"
                  required
                  placeholder="Vehicle Info (e.g. Activa KA-01-9988) *"
                  value={riderForm.vehicleInfo}
                  onChange={(e) => setRiderForm({ ...riderForm, vehicleInfo: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-warm-300 bg-white"
                />
                <input
                  type="text"
                  placeholder="Service Zone (e.g. Indiranagar)"
                  value={riderForm.serviceZone}
                  onChange={(e) => setRiderForm({ ...riderForm, serviceZone: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-warm-300 bg-white"
                />
                <input
                  type="tel"
                  placeholder="Phone Number"
                  value={riderForm.phone}
                  onChange={(e) => setRiderForm({ ...riderForm, phone: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-warm-300 bg-white"
                />
                <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
                  <button
                    type="submit"
                    disabled={isActing}
                    className="px-5 py-2.5 rounded-xl bg-[#14171B] text-white font-bold cursor-pointer"
                  >
                    Create Verified Rider Account
                  </button>
                </div>
              </form>
            )}

            <div className="divide-y divide-warm-100">
              {deliveryPartners.map((d) => (
                <div key={d.userId} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold text-[#14171B]">
                      {d.fullName || d.email} <span className="font-mono text-charcoal-500">#{d.userId}</span>
                    </div>
                    <div className="text-charcoal-600">
                      {d.email} · {d.vehicleInfo || 'No vehicle info'}
                      {d.serviceZone ? ` · Zone: ${d.serviceZone}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        d.available ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {d.available ? 'FREE / ONLINE' : 'OFFLINE'}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${APPROVAL_BADGE_CLASS[d.approvalStatus || 'APPROVED']}`}>
                      {d.approvalStatus || 'APPROVED'}
                    </span>
                    {d.approvalStatus !== 'APPROVED' && (
                      <button
                        onClick={() => handlePartnerApproval(d, 'APPROVED')}
                        className="px-2.5 py-1 bg-[#22C55E] text-white rounded-lg font-bold cursor-pointer"
                      >
                        Approve
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {(activeSection === 'dashboard' || activeSection === 'orders') && (
          <div className="bg-white rounded-3xl p-6 border border-warm-200 shadow-card space-y-3">
            <h2 className="text-lg font-bold text-[#14171B]">All Platform Orders</h2>
            {orders.length === 0 ? (
              <p className="text-xs text-charcoal-600 py-6 text-center">No orders placed yet.</p>
            ) : (
              <div className="divide-y divide-warm-100">
                {orders.map((o) => {
                  const statusInfo = getOrderStatusDetails(o.status);
                  return (
                    <div key={o.orderId} className="py-3 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-bold text-[#14171B]">Order #{o.orderId}</div>
                        <div className="text-charcoal-600">
                          Customer #{o.userId} · Restaurant #{o.restaurantId}
                          {o.deliveryPartnerId ? ` · Rider #${o.deliveryPartnerId}` : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-bold text-[#14171B]">{formatCurrency(o.totalAmount)}</span>
                        <span className={`px-3 py-1 rounded-full text-[11px] font-bold ${statusInfo.badgeClass}`}>
                          {statusInfo.label}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeSection === 'transactions' && (
          <div className="bg-white rounded-3xl p-6 border border-warm-200 shadow-card space-y-3">
            <h2 className="text-lg font-bold text-[#14171B] flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-[#22C55E]" />
              <span>Payment Transactions (Payment Service :8084)</span>
            </h2>
            {payments.length === 0 ? (
              <p className="text-xs text-charcoal-600 py-6 text-center">No payment transactions recorded yet.</p>
            ) : (
              <div className="divide-y divide-warm-100">
                {payments.map((p) => (
                  <div key={p.paymentId} className="py-3 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-[#14171B]">Payment #{p.paymentId}</div>
                      <div className="text-charcoal-600">Order #{p.orderId}</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-[#14171B]">{formatCurrency(p.amount)}</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold">
                        {p.paymentStatus}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeSection === 'reports' && (
          <div className="bg-white rounded-3xl p-6 border border-warm-200 shadow-card space-y-5">
            <h2 className="text-lg font-bold text-[#14171B] flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-[#FF5A1F]" />
              <span>Platform Analytics &amp; Operational Notes</span>
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
              {(['PLACED', 'ACCEPTED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'REJECTED'] as const).map(
                (st) => {
                  const count = orders.filter((o) => o.status.toUpperCase() === st).length;
                  const pct = orders.length > 0 ? Math.round((count / orders.length) * 100) : 0;
                  return (
                    <div key={st} className="p-4 rounded-2xl bg-warm-50 border border-warm-200 space-y-1.5">
                      <div className="font-bold text-charcoal-600 text-[10px]">{st}</div>
                      <div className="text-2xl font-black text-[#14171B]">{count}</div>
                      <div className="h-1.5 bg-warm-200 rounded-full overflow-hidden">
                        <div className="h-full bg-[#FF5A1F]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                }
              )}
            </div>

            <div className="p-4 rounded-2xl bg-warm-50 border border-warm-200 text-xs text-charcoal-700">
              <strong>Backend Capability Note:</strong> Refunds and complaint tickets are not exposed by the current <code>payment-service</code> / <code>order-service</code> Spring Boot APIs, so no simulated refund buttons are shown here.
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
