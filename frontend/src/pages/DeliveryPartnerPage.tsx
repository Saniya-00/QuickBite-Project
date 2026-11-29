import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Bike,
  CheckCircle2,
  Clock,
  MapPin,
  RefreshCw,
  AlertCircle,
  Navigation,
  Power,
  XCircle,
  DollarSign,
  Phone,
  Radio,
  Sparkles,
  Store,
  User,
  SkipForward,
  Check,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { orderService } from '../services/orderService';
import { restaurantService } from '../services/restaurantService';
import { EnrichedRestaurant, OrderResponse } from '../types/api';
import { formatCurrency, getOrderStatusDetails } from '../utils/formatters';
import { soundEngine } from '../utils/soundEffects';

export const DeliveryPartnerPage: React.FC = () => {
  const { user, updateProfile } = useAuth();
  const location = useLocation();

  const [availableOrders, setAvailableOrders] = useState<OrderResponse[]>([]);
  const [myOrders, setMyOrders] = useState<OrderResponse[]>([]);
  const [restaurants, setRestaurants] = useState<Record<number, EnrichedRestaurant>>({});
  const [skippedOrderIds, setSkippedOrderIds] = useState<number[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [updatingOrderId, setUpdatingOrderId] = useState<number | null>(null);
  const [togglingOnline, setTogglingOnline] = useState(false);
  const [liveSeconds, setLiveSeconds] = useState(0);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const prevAvailableCountRef = useRef<number>(0);

  const isOnline = user?.available ?? true;
  const activeTab: 'dashboard' | 'assignments' | 'history' | 'earnings' = location.pathname.endsWith('/assignments')
    ? 'assignments'
    : location.pathname.endsWith('/history')
    ? 'history'
    : location.pathname.endsWith('/earnings')
    ? 'earnings'
    : 'dashboard';

  const notify = (type: 'success' | 'error', message: string) => {
    setBanner({ type, message });
    setTimeout(() => setBanner(null), 4000);
  };

  const loadDeliveries = async (silent = false) => {
    if (!silent) setIsLoading(true);
    try {
      const [avail, mine, allRestaurants] = await Promise.all([
        orderService.listAvailableForDelivery(),
        orderService.listMyDeliveries(),
        restaurantService.listRestaurants(),
      ]);
      const restMap: Record<number, EnrichedRestaurant> = {};
      allRestaurants.forEach((r) => {
        restMap[r.restaurantId] = r;
      });
      setRestaurants(restMap);
      const sortedAvail = [...avail].sort((a, b) => b.orderId - a.orderId);
      const sortedMine = [...mine].sort((a, b) => b.orderId - a.orderId);

      if (silent && isOnline && sortedAvail.length > prevAvailableCountRef.current) {
        soundEngine.playKitchenBell();
      }
      prevAvailableCountRef.current = sortedAvail.length;

      setAvailableOrders(sortedAvail);
      setMyOrders(sortedMine);
      setLastSyncedAt(new Date());
    } catch (err: unknown) {
      if (!silent) {
        notify('error', (err as Error)?.message || 'Failed to load live delivery radar.');
      }
    } finally {
      if (!silent) setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDeliveries(false);
  }, []);

  // Rapido-style live 4s polling radar whenever rider is ONLINE
  useEffect(() => {
    if (!isOnline) return;
    const interval = setInterval(() => {
      loadDeliveries(true);
    }, 4000);
    return () => clearInterval(interval);
  }, [isOnline]);

  const activeAssigned = useMemo(
    () => myOrders.filter((o) => o.status.toUpperCase() !== 'DELIVERED'),
    [myOrders],
  );
  const completed = useMemo(
    () => myOrders.filter((o) => o.status.toUpperCase() === 'DELIVERED'),
    [myOrders],
  );
  const isFree = isOnline && activeAssigned.length === 0;
  const visibleIncoming = useMemo(
    () => availableOrders.filter((o) => !skippedOrderIds.includes(o.orderId)),
    [availableOrders, skippedOrderIds],
  );

  // Live trip elapsed timer when an active delivery is in progress
  useEffect(() => {
    if (activeAssigned.length === 0) {
      setLiveSeconds(0);
      return;
    }
    const current = activeAssigned[0];
    const startMs = current.assignedAt ? new Date(current.assignedAt).getTime() : Date.now();
    const tick = () => {
      setLiveSeconds(Math.max(0, Math.floor((Date.now() - startMs) / 1000)));
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [activeAssigned]);

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const totalEarnings = completed.reduce(
    (sum, o) => sum + Math.max(3.5, Number(o.totalAmount || 0) * 0.12),
    0,
  );

  const handleToggleAvailability = async () => {
    setTogglingOnline(true);
    try {
      await updateProfile({ available: !isOnline });
      if (!isOnline) {
        soundEngine.playKitchenBell();
        notify('success', 'You are ONLINE & FREE — Live Rapido-style order radar activated.');
        await loadDeliveries(true);
      } else {
        notify('success', 'You are now OFFLINE — New delivery requests paused.');
      }
    } catch (err: unknown) {
      notify('error', (err as Error)?.message || 'Failed to update duty availability.');
    } finally {
      setTogglingOnline(false);
    }
  };

  const handleApproveOrder = async (orderId: number) => {
    if (!isOnline) {
      notify('error', 'Switch your duty status to ONLINE (Free) before accepting orders.');
      return;
    }
    if (activeAssigned.length > 0) {
      notify('error', 'Complete or release your active live delivery before accepting another.');
      return;
    }
    setUpdatingOrderId(orderId);
    try {
      await orderService.assignDelivery(orderId);
      soundEngine.playKitchenBell();
      notify('success', `Order #${orderId} approved! Live delivery route started.`);
      await loadDeliveries(true);
    } catch (err: unknown) {
      notify('error', (err as Error)?.message || 'Could not claim order.');
      await loadDeliveries(true);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleRelease = async (orderId: number) => {
    setUpdatingOrderId(orderId);
    try {
      await orderService.releaseDelivery(orderId);
      notify('success', `Order #${orderId} returned to the live pool. You are FREE again.`);
      await loadDeliveries(true);
    } catch (err: unknown) {
      notify('error', (err as Error)?.message || 'Could not release delivery.');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleStatusChange = async (orderId: number, nextStatus: 'OUT_FOR_DELIVERY' | 'DELIVERED') => {
    setUpdatingOrderId(orderId);
    try {
      await orderService.updateOrderStatus(orderId, nextStatus);
      soundEngine.playOrderSuccess();
      notify(
        'success',
        nextStatus === 'OUT_FOR_DELIVERY'
          ? `Order #${orderId} picked up — Live delivery in progress!`
          : `Order #${orderId} delivered! You are now FREE for the next order.`,
      );
      await loadDeliveries(true);
    } catch (err: unknown) {
      notify('error', (err as Error)?.message || 'Failed to update delivery status.');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  return (
    <div className="pt-28 pb-20 min-h-screen bg-[#FAF8F5]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Rapido Captain Top Bar */}
        <div className="bg-[#14171B] text-white rounded-4xl p-6 sm:p-8 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FF5A1F] bg-[#FF5A1F]/15 px-3 py-1 rounded-full">
                <Bike className="w-3.5 h-3.5" /> Rapido-Style Live Rider Console
              </span>
              {isOnline && (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300">
                  <Radio className="w-3 h-3 animate-pulse" />
                  {activeAssigned.length > 0 ? 'LIVE TRIP IN PROGRESS' : 'LIVE RADAR · FREE'}
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-black font-editorial">
              {user?.fullName || user?.email?.split('@')[0]} — Rider Dispatch
            </h1>
            <p className="text-xs sm:text-sm text-warm-200">
              {user?.email} · {user?.vehicleInfo || 'Verified Two-Wheeler'}
              {user?.serviceZone ? ` · Zone: ${user.serviceZone}` : ''}
              {lastSyncedAt && ` · Synced ${lastSyncedAt.toLocaleTimeString()}`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleToggleAvailability}
              disabled={togglingOnline}
              className={`inline-flex items-center gap-2 px-5 py-3 rounded-2xl text-xs font-bold border transition-all cursor-pointer ${
                isOnline
                  ? activeAssigned.length > 0
                    ? 'bg-amber-500 text-[#14171B] border-amber-400'
                    : 'bg-[#22C55E] text-white border-emerald-500 shadow-lg'
                  : 'bg-white/10 text-warm-200 border-white/20 hover:bg-white/20'
              }`}
            >
              <Power className="w-4 h-4" />
              <span>
                {!isOnline
                  ? 'DUTY OFF · Go Online'
                  : activeAssigned.length > 0
                  ? 'ON ACTIVE TRIP (Busy)'
                  : 'FREE · Online & Ready'}
              </span>
            </button>

            <button
              onClick={() => loadDeliveries(false)}
              className="inline-flex items-center gap-2 px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-2xl text-xs font-bold transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Sync Radar</span>
            </button>
          </div>
        </div>

        {/* Navigation */}
        <div className="flex flex-wrap gap-2">
          {[
            { path: '/delivery/dashboard', label: 'Live Dispatch', key: 'dashboard' },
            { path: '/delivery/assignments', label: `Order Radar (${visibleIncoming.length})`, key: 'assignments' },
            { path: '/delivery/history', label: `Trip History (${completed.length})`, key: 'history' },
            { path: '/delivery/earnings', label: 'Payouts', key: 'earnings' },
            { path: '/delivery/profile', label: 'Rider Profile', key: 'profile' },
          ].map((tab) => (
            <Link
              key={tab.path}
              to={tab.path}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === tab.key
                  ? 'bg-[#FF5A1F] text-white shadow-sm'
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
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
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
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-3xl border border-warm-200 shadow-card">
            <div className="text-xs font-bold text-charcoal-600 uppercase">Rider Availability</div>
            <div className={`text-2xl font-black mt-1 ${isFree ? 'text-[#22C55E]' : isOnline ? 'text-amber-600' : 'text-charcoal-500'}`}>
              {isFree ? 'FREE' : isOnline ? 'ON TRIP' : 'OFFLINE'}
            </div>
          </div>
          <div className="bg-white p-5 rounded-3xl border border-warm-200 shadow-card">
            <div className="text-xs font-bold text-charcoal-600 uppercase">Live Order Pings</div>
            <div className="text-3xl font-black text-[#FF5A1F] mt-1">{visibleIncoming.length}</div>
          </div>
          <div className="bg-white p-5 rounded-3xl border border-warm-200 shadow-card">
            <div className="text-xs font-bold text-charcoal-600 uppercase">Completed Trips</div>
            <div className="text-3xl font-black text-[#22C55E] mt-1">{completed.length}</div>
          </div>
          <div className="bg-white p-5 rounded-3xl border border-warm-200 shadow-card">
            <div className="text-xs font-bold text-charcoal-600 uppercase">Rider Earnings</div>
            <div className="text-3xl font-black text-[#14171B] mt-1">{formatCurrency(totalEarnings)}</div>
          </div>
        </div>

        {/* ACTIVE LIVE DELIVERY HUD (Rapido Trip Screen) */}
        {(activeTab === 'dashboard' || activeTab === 'assignments') && activeAssigned.length > 0 && (
          <div className="space-y-4">
            {activeAssigned.map((order) => {
              const rest = restaurants[order.restaurantId];
              const isTransit = order.status.toUpperCase() === 'OUT_FOR_DELIVERY';
              const payout = Math.max(3.5, Number(order.totalAmount || 0) * 0.12);
              const progressPct = isTransit ? 75 : 35;

              return (
                <div
                  key={order.orderId}
                  className="bg-white rounded-4xl p-6 sm:p-8 border-2 border-[#FF5A1F] shadow-xl space-y-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF5A1F] text-white text-[11px] font-bold uppercase tracking-wider">
                        <Navigation className="w-3.5 h-3.5 animate-pulse" />
                        Live Order Delivery · #{order.orderId}
                      </span>
                      <h2 className="text-2xl font-black font-editorial text-[#14171B] mt-2">
                        {isTransit ? 'En Route to Customer Dropoff' : 'Heading to Restaurant Pickup'}
                      </h2>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="px-4 py-2 rounded-2xl bg-warm-50 border border-warm-200 text-center">
                        <div className="text-[10px] font-bold uppercase text-charcoal-500">Trip Timer</div>
                        <div className="text-sm font-mono font-black text-[#14171B] flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-[#FF5A1F]" />
                          {formatTimer(liveSeconds)}
                        </div>
                      </div>
                      <div className="px-4 py-2 rounded-2xl bg-emerald-50 border border-emerald-200 text-center">
                        <div className="text-[10px] font-bold uppercase text-emerald-700">Trip Payout</div>
                        <div className="text-sm font-black text-emerald-800">{formatCurrency(payout)}</div>
                      </div>
                    </div>
                  </div>

                  {/* Animated Rapido Route Progress Track */}
                  <div className="p-5 rounded-3xl bg-[#14171B] text-white space-y-4">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-emerald-400">1. Order Approved</span>
                      <span className={isTransit ? 'text-[#FF5A1F]' : 'text-warm-300'}>
                        2. Picked Up (Kitchen)
                      </span>
                      <span className="text-warm-400">3. Dropoff Complete</span>
                    </div>
                    <div className="relative h-3 bg-white/10 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-500 via-[#FF5A1F] to-amber-400 rounded-full transition-all duration-700"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-warm-200">
                      <span className="flex items-center gap-1">
                        <Bike className="w-3.5 h-3.5 text-[#FF5A1F]" />
                        {isTransit
                          ? 'Live GPS Tracking Active · Estimated arrival ~8 mins'
                          : 'Proceed to kitchen counter and collect order'}
                      </span>
                      <span className="font-mono">{progressPct}% complete</span>
                    </div>
                  </div>

                  {/* Pickup & Dropoff Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-2xl bg-warm-50 border border-warm-200 space-y-1.5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#FF5A1F] flex items-center gap-1">
                        <Store className="w-3.5 h-3.5" /> Pickup Point (Restaurant)
                      </div>
                      <div className="text-base font-bold text-[#14171B]">
                        {rest?.name || `Restaurant #${order.restaurantId}`}
                      </div>
                      <div className="text-xs text-charcoal-700 flex items-start gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#FF5A1F] shrink-0 mt-0.5" />
                        <span>{rest?.location || 'Kitchen Dispatch Counter'}</span>
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-warm-50 border border-warm-200 space-y-1.5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1">
                        <User className="w-3.5 h-3.5" /> Dropoff Point (Customer)
                      </div>
                      <div className="text-base font-bold text-[#14171B]">
                        {order.customerName || `Customer #${order.userId}`}
                      </div>
                      <div className="text-xs text-charcoal-700 flex items-start gap-1">
                        <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{order.deliveryAddress || `Saved Delivery Address (User #${order.userId})`}</span>
                      </div>
                      {order.customerPhone && (
                        <div className="text-xs text-charcoal-700 flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5 text-charcoal-500" />
                          <span>{order.customerPhone}</span>
                        </div>
                      )}
                      {order.deliveryInstructions && (
                        <div className="text-[11px] text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg mt-1">
                          Note: {order.deliveryInstructions}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Single-Tap Trip Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-warm-100">
                    <div className="text-xs text-charcoal-600">
                      Order Value: <strong className="text-[#14171B]">{formatCurrency(order.totalAmount)}</strong>
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                      {!isTransit ? (
                        <>
                          <button
                            onClick={() => handleStatusChange(order.orderId, 'OUT_FOR_DELIVERY')}
                            disabled={updatingOrderId === order.orderId}
                            className="inline-flex items-center gap-2 px-6 py-3 bg-[#FF5A1F] hover:bg-tangerine-600 text-white text-xs font-bold rounded-2xl shadow-glow-tangerine cursor-pointer"
                          >
                            <Navigation className="w-4 h-4" />
                            <span>Picked Up · Start Live Delivery</span>
                          </button>
                          <button
                            onClick={() => handleRelease(order.orderId)}
                            disabled={updatingOrderId === order.orderId}
                            className="inline-flex items-center gap-1.5 px-4 py-3 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-2xl cursor-pointer"
                          >
                            <XCircle className="w-4 h-4" />
                            <span>Release Run</span>
                          </button>
                        </>
                      ) : (
                        <button
                          onClick={() => handleStatusChange(order.orderId, 'DELIVERED')}
                          disabled={updatingOrderId === order.orderId}
                          className="inline-flex items-center gap-2 px-6 py-3 bg-[#22C55E] hover:bg-emerald-600 text-white text-xs font-bold rounded-2xl shadow-lg cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Complete Delivery · Mark Delivered</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* RAPIDO-STYLE INCOMING ORDER REQUEST FEED (When ONLINE & FREE) */}
        {(activeTab === 'dashboard' || activeTab === 'assignments') && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[#14171B] flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#FF5A1F]" />
                <span>Incoming Live Delivery Requests</span>
              </h2>
              {skippedOrderIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSkippedOrderIds([])}
                  className="text-xs font-bold text-[#FF5A1F] hover:underline cursor-pointer"
                >
                  Show {skippedOrderIds.length} skipped request(s)
                </button>
              )}
            </div>

            {!isOnline ? (
              <div className="bg-white rounded-3xl p-8 text-center border border-warm-200 shadow-card space-y-3">
                <Power className="w-9 h-9 text-charcoal-500 mx-auto" />
                <p className="text-sm text-charcoal-700 font-bold">
                  You are currently OFFLINE
                </p>
                <p className="text-xs text-charcoal-600">
                  Switch duty status to <strong>FREE · Online &amp; Ready</strong> above to see live orders and approve runs.
                </p>
              </div>
            ) : activeAssigned.length > 0 ? (
              <div className="bg-amber-50 rounded-3xl p-5 border border-amber-200 text-xs text-amber-950 font-semibold">
                You are currently busy on Live Delivery #{activeAssigned[0].orderId}. Complete or release it to become FREE and approve new orders ({visibleIncoming.length} waiting in radar).
              </div>
            ) : visibleIncoming.length === 0 ? (
              <div className="bg-white rounded-3xl p-8 text-center border border-warm-200 shadow-card space-y-2">
                <Radio className="w-8 h-8 text-emerald-500 mx-auto animate-pulse" />
                <p className="text-sm font-bold text-[#14171B]">Listening for incoming kitchen orders...</p>
                <p className="text-xs text-charcoal-600">
                  Radar auto-syncs every 4 seconds. Orders accepted by a restaurant appear here automatically for approval.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {visibleIncoming.map((order) => {
                  const rest = restaurants[order.restaurantId];
                  const statusInfo = getOrderStatusDetails(order.status);
                  const estPayout = Math.max(3.5, Number(order.totalAmount || 0) * 0.12);
                  return (
                    <div
                      key={order.orderId}
                      className="bg-white rounded-3xl p-6 border-2 border-emerald-200 shadow-card space-y-4 hover:border-[#FF5A1F] transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                            <Radio className="w-3 h-3 animate-pulse" /> Incoming Request · #{order.orderId}
                          </div>
                          <h3 className="text-lg font-bold text-[#14171B] mt-2">
                            {rest?.name || `Restaurant #${order.restaurantId}`}
                          </h3>
                        </div>
                        <div className="text-right">
                          <div className="text-[10px] font-bold uppercase text-charcoal-500">Est. Payout</div>
                          <div className="text-lg font-black text-[#22C55E]">{formatCurrency(estPayout)}</div>
                        </div>
                      </div>

                      <div className="space-y-2 bg-warm-50 p-3.5 rounded-2xl border border-warm-200 text-xs">
                        <div className="flex items-start gap-2">
                          <Store className="w-3.5 h-3.5 text-[#FF5A1F] shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold text-[#14171B]">Pickup:</span>{' '}
                            {rest?.location || `Restaurant #${order.restaurantId}`}
                          </div>
                        </div>
                        <div className="flex items-start gap-2">
                          <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold text-[#14171B]">Dropoff:</span>{' '}
                            {order.deliveryAddress || `Customer #${order.userId}`}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-warm-100">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${statusInfo.badgeClass}`}>
                          Kitchen: {statusInfo.label} · {formatCurrency(order.totalAmount)}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSkippedOrderIds((prev) => [...prev, order.orderId])}
                            className="inline-flex items-center gap-1 px-3 py-2 bg-warm-100 hover:bg-warm-200 text-charcoal-700 text-xs font-bold rounded-xl cursor-pointer"
                          >
                            <SkipForward className="w-3.5 h-3.5" />
                            <span>Skip</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleApproveOrder(order.orderId)}
                            disabled={updatingOrderId === order.orderId}
                            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#22C55E] hover:bg-emerald-600 text-white text-xs font-bold rounded-xl shadow cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Approve &amp; Accept</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Completed Deliveries & Earnings */}
        {(activeTab === 'dashboard' || activeTab === 'history' || activeTab === 'earnings') && (
          <div className="bg-white rounded-3xl p-6 border border-warm-200 shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#14171B]">
                {activeTab === 'earnings' ? 'Completed Deliveries & Earnings Breakdown' : 'Completed Deliveries'}
              </h2>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#22C55E]">
                <DollarSign className="w-4 h-4" />
                <span>Total Earned: {formatCurrency(totalEarnings)}</span>
              </span>
            </div>

            {completed.length === 0 ? (
              <p className="text-xs text-charcoal-600 py-4 text-center">No completed deliveries yet.</p>
            ) : (
              <div className="divide-y divide-warm-100">
                {completed.map((order) => {
                  const payout = Math.max(3.5, Number(order.totalAmount || 0) * 0.12);
                  return (
                    <div key={order.orderId} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div>
                        <span className="font-bold text-[#14171B]">Order #{order.orderId}</span>
                        <span className="text-charcoal-600 ml-2">
                          {restaurants[order.restaurantId]?.name || `Restaurant #${order.restaurantId}`}
                        </span>
                        {order.deliveryAddress && (
                          <span className="text-charcoal-500 ml-2">→ {order.deliveryAddress}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-charcoal-600">Order: {formatCurrency(order.totalAmount)}</span>
                        <span className="font-bold text-[#22C55E]">Payout: {formatCurrency(payout)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
