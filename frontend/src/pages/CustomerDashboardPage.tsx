import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ShoppingBag,
  Bell,
  MapPin,
  Phone,
  User,
  ArrowRight,
  CheckCircle2,
  UtensilsCrossed,
  Clock,
  Save,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { orderService } from '../services/orderService';
import { restaurantService } from '../services/restaurantService';
import { notificationService } from '../services/notificationService';
import { EnrichedRestaurant, NotificationResponse, OrderResponse } from '../types/api';
import { formatCurrency, getOrderStatusDetails } from '../utils/formatters';

export const CustomerDashboardPage: React.FC = () => {
  const { user, updateProfile } = useAuth();
  const location = useLocation();
  const isProfileView = location.pathname === '/customer/profile';

  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [restaurants, setRestaurants] = useState<Record<number, EnrichedRestaurant>>({});
  const [notifications, setNotifications] = useState<NotificationResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(user?.address || '');
  const [isSaving, setIsSaving] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    setFullName(user?.fullName || '');
    setPhone(user?.phone || '');
    setAddress(user?.address || '');
  }, [user]);

  const loadDashboard = async () => {
    if (!user?.userId) return;
    setIsLoading(true);
    try {
      const [userOrders, restList, notifList] = await Promise.all([
        orderService.listOrdersByUser(user.userId),
        restaurantService.listRestaurants(),
        notificationService.getByUser(user.userId).catch(() => []),
      ]);
      const restMap: Record<number, EnrichedRestaurant> = {};
      restList.forEach((r) => {
        restMap[r.restaurantId] = r;
      });
      setRestaurants(restMap);
      setOrders([...userOrders].sort((a, b) => b.orderId - a.orderId));
      setNotifications(notifList);
    } catch (err: unknown) {
      setBanner({ type: 'error', message: (err as Error)?.message || 'Failed to load dashboard data.' });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [user?.userId]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setBanner(null);
    try {
      await updateProfile({ fullName, phone, address });
      setBanner({ type: 'success', message: 'Customer profile and delivery address saved.' });
    } catch (err: unknown) {
      setBanner({ type: 'error', message: (err as Error)?.message || 'Failed to save profile.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleMarkAllRead = async () => {
    if (!user?.userId) return;
    try {
      await notificationService.markAllAsRead(user.userId);
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch {
      // ignore
    }
  };

  const activeOrders = orders.filter(
    (o) => !['DELIVERED', 'REJECTED'].includes(o.status.toUpperCase())
  );
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="pt-28 pb-20 min-h-screen bg-[#FAF8F5]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header & Customer Sub-Navigation */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#FF5A1F] bg-tangerine-50 px-3 py-1 rounded-full border border-tangerine-200">
              Customer Portal
            </span>
            <h1 className="text-3xl sm:text-4xl font-black font-editorial text-[#14171B] mt-2">
              {isProfileView
                ? 'My Profile & Saved Address'
                : `Welcome back, ${user?.fullName || user?.email?.split('@')[0]}`}
            </h1>
            <p className="text-xs sm:text-sm text-charcoal-700">
              Signed in as <span className="font-mono font-semibold">{user?.email}</span> (User #{user?.userId})
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to="/customer/dashboard"
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                !isProfileView
                  ? 'bg-[#14171B] text-white'
                  : 'bg-white text-[#14171B] border border-warm-200 hover:bg-warm-100'
              }`}
            >
              Overview
            </Link>
            <Link
              to="/customer/restaurants"
              className="px-4 py-2 rounded-xl text-xs font-bold bg-white text-[#14171B] border border-warm-200 hover:bg-warm-100 transition-all"
            >
              Restaurants
            </Link>
            <Link
              to="/customer/orders"
              className="px-4 py-2 rounded-xl text-xs font-bold bg-white text-[#14171B] border border-warm-200 hover:bg-warm-100 transition-all"
            >
              My Orders
            </Link>
            <Link
              to="/customer/profile"
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                isProfileView
                  ? 'bg-[#14171B] text-white'
                  : 'bg-white text-[#14171B] border border-warm-200 hover:bg-warm-100'
              }`}
            >
              Profile
            </Link>
          </div>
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

        {isProfileView ? (
          <div className="bg-white rounded-4xl p-6 sm:p-8 border border-warm-200 shadow-card max-w-2xl">
            <form onSubmit={handleSaveProfile} className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-charcoal-700 uppercase tracking-wider mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-charcoal-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your name"
                    className="w-full pl-10 pr-4 py-3 bg-warm-50 border border-warm-200 rounded-xl text-sm text-[#14171B]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-charcoal-700 uppercase tracking-wider mb-1.5">
                  Phone Number
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-charcoal-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full pl-10 pr-4 py-3 bg-warm-50 border border-warm-200 rounded-xl text-sm text-[#14171B]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-charcoal-700 uppercase tracking-wider mb-1.5">
                  Saved Delivery Address
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-charcoal-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Street, apartment, city"
                    className="w-full pl-10 pr-4 py-3 bg-warm-50 border border-warm-200 rounded-xl text-sm text-[#14171B]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#FF5A1F] hover:bg-tangerine-600 disabled:opacity-60 text-white text-sm font-bold rounded-2xl shadow-glow-tangerine cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{isSaving ? 'Saving...' : 'Save Profile'}</span>
              </button>
            </form>
          </div>
        ) : (
          <>
            {/* KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white p-5 rounded-3xl border border-warm-200 shadow-card flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-charcoal-600 uppercase">Active Deliveries</div>
                  <div className="text-3xl font-black text-[#FF5A1F] mt-1">{activeOrders.length}</div>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-tangerine-50 text-[#FF5A1F] flex items-center justify-center">
                  <Clock className="w-5 h-5" />
                </div>
              </div>

              <div className="bg-white p-5 rounded-3xl border border-warm-200 shadow-card flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-charcoal-600 uppercase">Total Orders</div>
                  <div className="text-3xl font-black text-[#14171B] mt-1">{orders.length}</div>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-warm-100 text-[#14171B] flex items-center justify-center">
                  <ShoppingBag className="w-5 h-5" />
                </div>
              </div>

              <div className="bg-white p-5 rounded-3xl border border-warm-200 shadow-card flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-charcoal-600 uppercase">Unread Updates</div>
                  <div className="text-3xl font-black text-[#22C55E] mt-1">{unreadCount}</div>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-[#22C55E] flex items-center justify-center">
                  <Bell className="w-5 h-5" />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Recent Orders */}
              <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-warm-200 shadow-card space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-[#14171B]">Your Recent Orders</h2>
                  <Link
                    to="/customer/restaurants"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FF5A1F] hover:underline"
                  >
                    <UtensilsCrossed className="w-3.5 h-3.5" />
                    <span>Order Food</span>
                  </Link>
                </div>

                {isLoading ? (
                  <div className="h-28 bg-warm-50 rounded-2xl animate-pulse" />
                ) : orders.length === 0 ? (
                  <div className="p-8 text-center bg-warm-50 rounded-2xl space-y-3">
                    <p className="text-sm text-charcoal-700">You haven't placed any orders yet.</p>
                    <Link
                      to="/customer/restaurants"
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#FF5A1F] text-white text-xs font-bold rounded-2xl"
                    >
                      <span>Browse Restaurants</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ) : (
                  <div className="divide-y divide-warm-100">
                    {orders.slice(0, 5).map((order) => {
                      const info = getOrderStatusDetails(order.status);
                      return (
                        <div key={order.orderId} className="py-3.5 flex items-center justify-between gap-3">
                          <div>
                            <div className="text-sm font-bold text-[#14171B]">
                              {restaurants[order.restaurantId]?.name || `Restaurant #${order.restaurantId}`}
                            </div>
                            <div className="text-xs text-charcoal-600">
                              Order #{order.orderId} · {formatCurrency(order.totalAmount)}
                            </div>
                          </div>
                          <div className="flex items-center gap-2.5">
                            <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${info.badgeClass}`}>
                              {info.label}
                            </span>
                            <Link
                              to={`/track/${order.orderId}`}
                              className="text-xs font-bold text-[#FF5A1F] hover:underline"
                            >
                              Track
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Live Notifications from Notification Service */}
              <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-warm-200 shadow-card space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-[#14171B]">Order Notifications</h2>
                  {unreadCount > 0 && (
                    <button
                      onClick={handleMarkAllRead}
                      className="text-xs font-bold text-[#FF5A1F] hover:underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                  )}
                </div>

                {notifications.length === 0 ? (
                  <div className="p-6 text-center bg-warm-50 rounded-2xl text-xs text-charcoal-600">
                    No notifications yet. Order updates from Notification Service (:8085) appear here automatically.
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-80 overflow-y-auto">
                    {notifications.slice(0, 8).map((n) => (
                      <div
                        key={n.id}
                        className={`p-3 rounded-2xl border text-xs ${
                          n.read
                            ? 'bg-warm-50 border-warm-200 text-charcoal-700'
                            : 'bg-tangerine-50/60 border-tangerine-200 text-[#14171B]'
                        }`}
                      >
                        <div className="flex items-center justify-between font-bold">
                          <span>{n.title}</span>
                          {!n.read && <span className="w-2 h-2 rounded-full bg-[#FF5A1F]" />}
                        </div>
                        <p className="mt-0.5 text-charcoal-700">{n.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

