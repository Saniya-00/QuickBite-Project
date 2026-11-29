import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ChefHat,
  CheckCircle2,
  XCircle,
  Plus,
  Edit2,
  Trash2,
  RefreshCw,
  AlertCircle,
  MapPin,
  Flame,
  Bell,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { restaurantService } from '../services/restaurantService';
import { orderService } from '../services/orderService';
import { notificationService } from '../services/notificationService';
import {
  EnrichedMenuItem,
  EnrichedRestaurant,
  MenuItemRequest,
  NotificationResponse,
  OrderResponse,
  RestaurantRequest,
} from '../types/api';
import { formatCurrency, getOrderStatusDetails } from '../utils/formatters';
import { soundEngine } from '../utils/soundEffects';

export const RestaurantDashboardPage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const location = useLocation();

  const [restaurant, setRestaurant] = useState<EnrichedRestaurant | null>(null);
  const [menuItems, setMenuItems] = useState<EnrichedMenuItem[]>([]);
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [notifications, setNotifications] = useState<NotificationResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);

  const [isMenuModalOpen, setIsMenuModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<EnrichedMenuItem | null>(null);
  const [menuForm, setMenuForm] = useState<MenuItemRequest>({ name: '', price: 15, available: true });
  const [profileForm, setProfileForm] = useState<RestaurantRequest>({ name: '', location: '' });
  const [createForm, setCreateForm] = useState<RestaurantRequest>({
    name: user?.businessName || '',
    location: user?.businessAddress || '',
  });
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const activeTab: 'dashboard' | 'menu' | 'orders' | 'analytics' | 'profile' = location.pathname.endsWith('/menu')
    ? 'menu'
    : location.pathname.endsWith('/orders')
    ? 'orders'
    : location.pathname.endsWith('/analytics')
    ? 'analytics'
    : location.pathname.endsWith('/profile')
    ? 'profile'
    : 'dashboard';

  const notify = (type: 'success' | 'error', message: string) => {
    setBanner({ type, message });
    setTimeout(() => setBanner(null), 3500);
  };

  const myRestaurantId = user?.restaurantId;

  const loadOwnData = async () => {
    setIsLoading(true);
    try {
      let targetRestId = myRestaurantId;
      if (!targetRestId) {
        const all = await restaurantService.listRestaurants();
        const owned = all.find((r) => r.ownerUserId === user?.userId);
        targetRestId = owned?.restaurantId;
      }

      if (!targetRestId) {
        setRestaurant(null);
        setMenuItems([]);
        setOrders([]);
        setIsLoading(false);
        return;
      }

      const [rest, menu, restOrders, restNotifs] = await Promise.all([
        restaurantService.getRestaurant(targetRestId),
        restaurantService.listMenu(targetRestId),
        orderService.listOrdersByRestaurant(targetRestId),
        notificationService.getByRestaurant(targetRestId).catch(() => []),
      ]);
      setRestaurant(rest);
      setProfileForm({ name: rest.name, location: rest.location });
      setMenuItems(menu);
      setOrders([...restOrders].sort((a, b) => b.orderId - a.orderId));
      setNotifications(restNotifs);
    } catch (err: unknown) {
      notify('error', (err as Error)?.message || 'Failed to load restaurant portal.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadOwnData();
  }, [user?.userId, user?.restaurantId]);

  const handleCreateOwnRestaurant = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    try {
      await restaurantService.createRestaurant(createForm);
      await refreshUser();
      await loadOwnData();
      notify('success', 'Your restaurant profile is created.');
    } catch (err: unknown) {
      notify('error', (err as Error)?.message || 'Failed to create restaurant.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restaurant) return;
    setIsProcessing(true);
    try {
      const updated = await restaurantService.updateRestaurant(restaurant.restaurantId, profileForm);
      setRestaurant(updated);
      notify('success', 'Restaurant profile updated.');
    } catch (err: unknown) {
      notify('error', (err as Error)?.message || 'Failed to update restaurant profile.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleOrderDecision = async (orderId: number, decision: 'ACCEPT' | 'REJECT' | 'PREPARING') => {
    if (!restaurant) return;
    setIsProcessing(true);
    try {
      if (decision === 'ACCEPT') {
        await restaurantService.acceptOrder(restaurant.restaurantId, orderId);
        soundEngine.playKitchenBell();
        notify('success', `Order #${orderId} ACCEPTED.`);
      } else if (decision === 'REJECT') {
        await restaurantService.rejectOrder(restaurant.restaurantId, orderId);
        notify('success', `Order #${orderId} REJECTED.`);
      } else {
        await orderService.updateOrderStatus(orderId, 'PREPARING');
        notify('success', `Order #${orderId} moved to PREPARING.`);
      }
      await loadOwnData();
    } catch (err: unknown) {
      notify('error', (err as Error)?.message || 'Failed to update order.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSaveMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restaurant) return;
    setIsProcessing(true);
    try {
      if (editingItem) {
        await restaurantService.updateMenuItem(restaurant.restaurantId, editingItem.menuItemId, menuForm);
        notify('success', `Updated "${menuForm.name}".`);
      } else {
        await restaurantService.addMenuItem(restaurant.restaurantId, menuForm);
        notify('success', `Added "${menuForm.name}" to your menu.`);
      }
      setIsMenuModalOpen(false);
      setEditingItem(null);
      await loadOwnData();
    } catch (err: unknown) {
      notify('error', (err as Error)?.message || 'Failed to save menu item.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleToggleAvailability = async (item: EnrichedMenuItem) => {
    if (!restaurant) return;
    setIsProcessing(true);
    try {
      await restaurantService.updateMenuItem(restaurant.restaurantId, item.menuItemId, {
        name: item.name,
        price: item.price,
        available: !(item.available ?? true),
      });
      await loadOwnData();
    } catch (err: unknown) {
      notify('error', (err as Error)?.message || 'Failed to toggle availability.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDeleteMenuItem = async (item: EnrichedMenuItem) => {
    if (!restaurant) return;
    setIsProcessing(true);
    try {
      await restaurantService.deleteMenuItem(restaurant.restaurantId, item.menuItemId);
      notify('success', `Removed "${item.name}".`);
      await loadOwnData();
    } catch (err: unknown) {
      notify('error', (err as Error)?.message || 'Failed to delete menu item.');
    } finally {
      setIsProcessing(false);
    }
  };

  const incomingCount = orders.filter((o) => o.status.toUpperCase() === 'PLACED').length;
  const totalSales = orders
    .filter((o) => o.status.toUpperCase() !== 'REJECTED')
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

  return (
    <div className="pt-28 pb-20 min-h-screen bg-[#FAF8F5]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#FF5A1F] bg-tangerine-50 px-3 py-1 rounded-full border border-tangerine-200 inline-flex items-center gap-1.5">
              <ChefHat className="w-3.5 h-3.5" />
              <span>Restaurant Operations Portal</span>
            </span>
            <h1 className="text-3xl sm:text-4xl font-black font-editorial text-[#14171B] mt-2">
              {restaurant ? restaurant.name : 'Set Up Your Kitchen'}
            </h1>
            {restaurant && (
              <p className="text-xs sm:text-sm text-charcoal-700 flex items-center gap-1.5 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-[#FF5A1F]" />
                <span>{restaurant.location} · Restaurant #{restaurant.restaurantId}</span>
              </p>
            )}
          </div>

          <button
            onClick={loadOwnData}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-warm-200 rounded-2xl text-xs font-bold text-[#14171B] hover:bg-warm-100 cursor-pointer self-start"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        {/* Navigation */}
        {restaurant && (
          <div className="flex flex-wrap gap-2">
            {[
              { path: '/restaurant/dashboard', label: 'Overview', key: 'dashboard' },
              { path: '/restaurant/orders', label: `Orders (${orders.length})`, key: 'orders' },
              { path: '/restaurant/menu', label: `Menu (${menuItems.length})`, key: 'menu' },
              { path: '/restaurant/analytics', label: 'Analytics', key: 'analytics' },
              { path: '/restaurant/profile', label: 'Profile', key: 'profile' },
            ].map((tab) => (
              <Link
                key={tab.path}
                to={tab.path}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  activeTab === tab.key
                    ? 'bg-[#14171B] text-white'
                    : 'bg-white text-[#14171B] border border-warm-200 hover:bg-warm-100'
                }`}
              >
                {tab.label}
              </Link>
            ))}
          </div>
        )}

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

        {!isLoading && !restaurant ? (
          <div className="bg-white rounded-4xl p-8 border border-warm-200 shadow-card max-w-xl space-y-4">
            <h2 className="text-xl font-bold text-[#14171B]">Create Your Restaurant Listing</h2>
            <p className="text-xs text-charcoal-700">
              Your account is approved. Register your kitchen details below to start receiving orders.
            </p>
            <form onSubmit={handleCreateOwnRestaurant} className="space-y-4">
              <input
                type="text"
                required
                value={createForm.name}
                onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                placeholder="Restaurant Name"
                className="w-full px-4 py-3 bg-warm-50 border border-warm-200 rounded-xl text-sm"
              />
              <input
                type="text"
                required
                value={createForm.location}
                onChange={(e) => setCreateForm({ ...createForm, location: e.target.value })}
                placeholder="Restaurant Address"
                className="w-full px-4 py-3 bg-warm-50 border border-warm-200 rounded-xl text-sm"
              />
              <button
                type="submit"
                disabled={isProcessing}
                className="px-6 py-3 bg-[#FF5A1F] text-white text-sm font-bold rounded-2xl cursor-pointer"
              >
                Create Restaurant
              </button>
            </form>
          </div>
        ) : restaurant && (
          <>
            {/* KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-3xl border border-warm-200 shadow-card">
                <div className="text-xs font-bold text-charcoal-600 uppercase">Incoming Orders</div>
                <div className="text-3xl font-black text-[#FF5A1F] mt-1">{incomingCount}</div>
              </div>
              <div className="bg-white p-5 rounded-3xl border border-warm-200 shadow-card">
                <div className="text-xs font-bold text-charcoal-600 uppercase">Total Orders</div>
                <div className="text-3xl font-black text-[#14171B] mt-1">{orders.length}</div>
              </div>
              <div className="bg-white p-5 rounded-3xl border border-warm-200 shadow-card">
                <div className="text-xs font-bold text-charcoal-600 uppercase">Menu Items</div>
                <div className="text-3xl font-black text-[#14171B] mt-1">{menuItems.length}</div>
              </div>
              <div className="bg-white p-5 rounded-3xl border border-warm-200 shadow-card">
                <div className="text-xs font-bold text-charcoal-600 uppercase">Gross Sales</div>
                <div className="text-3xl font-black text-[#22C55E] mt-1">{formatCurrency(totalSales)}</div>
              </div>
            </div>

            {(activeTab === 'dashboard' || activeTab === 'orders') && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-8 bg-white rounded-3xl p-6 border border-warm-200 shadow-card space-y-4">
                  <h2 className="text-lg font-bold text-[#14171B]">Incoming &amp; Active Orders</h2>
                  {orders.length === 0 ? (
                    <p className="text-xs text-charcoal-600 py-8 text-center">No orders for your restaurant yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {orders.map((order) => {
                        const info = getOrderStatusDetails(order.status);
                        const st = order.status.toUpperCase();
                        return (
                          <div
                            key={order.orderId}
                            className="p-4 rounded-2xl border border-warm-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-bold text-[#14171B]">Order #{order.orderId}</span>
                                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${info.badgeClass}`}>
                                  {info.label}
                                </span>
                              </div>
                              <div className="text-xs text-charcoal-600 mt-0.5">
                                Customer #{order.userId} · Amount: {formatCurrency(order.totalAmount)}
                              </div>
                            </div>

                            <div className="flex flex-wrap gap-2">
                              {st === 'PLACED' && (
                                <>
                                  <button
                                    onClick={() => handleOrderDecision(order.orderId, 'ACCEPT')}
                                    disabled={isProcessing}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#22C55E] text-white text-xs font-bold rounded-xl cursor-pointer"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>Accept</span>
                                  </button>
                                  <button
                                    onClick={() => handleOrderDecision(order.orderId, 'REJECT')}
                                    disabled={isProcessing}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-rose-50 text-rose-700 text-xs font-bold rounded-xl cursor-pointer"
                                  >
                                    <XCircle className="w-3.5 h-3.5" />
                                    <span>Reject</span>
                                  </button>
                                </>
                              )}
                              {st === 'ACCEPTED' && (
                                <button
                                  onClick={() => handleOrderDecision(order.orderId, 'PREPARING')}
                                  disabled={isProcessing}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#FF5A1F] text-white text-xs font-bold rounded-xl cursor-pointer"
                                >
                                  <Flame className="w-3.5 h-3.5" />
                                  <span>Mark Preparing</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Kitchen Notifications */}
                <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-warm-200 shadow-card space-y-3">
                  <h2 className="text-lg font-bold text-[#14171B] flex items-center gap-2">
                    <Bell className="w-4 h-4 text-[#FF5A1F]" />
                    <span>Kitchen Alerts</span>
                  </h2>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-charcoal-600">No kitchen notifications yet.</p>
                  ) : (
                    <div className="space-y-2 max-h-80 overflow-y-auto">
                      {notifications.slice(0, 8).map((n) => (
                        <div key={n.id} className="p-3 rounded-2xl bg-warm-50 border border-warm-200 text-xs">
                          <div className="font-bold text-[#14171B]">{n.title}</div>
                          <div className="text-charcoal-700 mt-0.5">{n.message}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {(activeTab === 'dashboard' || activeTab === 'menu') && (
              <div className="bg-white rounded-3xl p-6 border border-warm-200 shadow-card space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-[#14171B]">Menu &amp; Item Availability</h2>
                  <button
                    onClick={() => {
                      setEditingItem(null);
                      setMenuForm({ name: '', price: 15, available: true });
                      setIsMenuModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#FF5A1F] text-white text-xs font-bold rounded-xl cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Dish</span>
                  </button>
                </div>

                <div className="divide-y divide-warm-100">
                  {menuItems.map((item) => {
                    const isAvail = item.available ?? true;
                    return (
                      <div key={item.menuItemId} className="py-3 flex items-center justify-between gap-4">
                        <div>
                          <div className="text-sm font-bold text-[#14171B] flex items-center gap-2">
                            <span>{item.name}</span>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                                isAvail ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                              }`}
                            >
                              {isAvail ? 'Available' : 'Unavailable'}
                            </span>
                          </div>
                          <div className="text-xs text-charcoal-600">{formatCurrency(item.price)}</div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleToggleAvailability(item)}
                            title="Toggle item availability"
                            className="p-2 rounded-xl bg-warm-50 hover:bg-warm-100 text-[#14171B] cursor-pointer"
                          >
                            {isAvail ? (
                              <ToggleRight className="w-5 h-5 text-[#22C55E]" />
                            ) : (
                              <ToggleLeft className="w-5 h-5 text-charcoal-500" />
                            )}
                          </button>
                          <button
                            onClick={() => {
                              setEditingItem(item);
                              setMenuForm({ name: item.name, price: item.price, available: isAvail });
                              setIsMenuModalOpen(true);
                            }}
                            className="p-2 rounded-xl bg-warm-50 hover:bg-warm-100 text-[#14171B] cursor-pointer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteMenuItem(item)}
                            className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === 'analytics' && (
              <div className="bg-white rounded-3xl p-6 border border-warm-200 shadow-card space-y-4">
                <h2 className="text-lg font-bold text-[#14171B]">Restaurant Sales &amp; Order Analytics</h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                  {(['PLACED', 'ACCEPTED', 'PREPARING', 'DELIVERED'] as const).map((status) => (
                    <div key={status} className="p-4 rounded-2xl bg-warm-50 border border-warm-200">
                      <div className="font-bold text-charcoal-600">{status}</div>
                      <div className="text-2xl font-black text-[#14171B] mt-1">
                        {orders.filter((o) => o.status.toUpperCase() === status).length}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'profile' && (
              <div className="bg-white rounded-3xl p-6 border border-warm-200 shadow-card max-w-xl space-y-4">
                <h2 className="text-lg font-bold text-[#14171B]">Edit Restaurant Profile</h2>
                <form onSubmit={handleUpdateProfile} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-charcoal-700 uppercase mb-1">Name</label>
                    <input
                      type="text"
                      required
                      value={profileForm.name}
                      onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                      className="w-full px-4 py-3 bg-warm-50 border border-warm-200 rounded-xl text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-charcoal-700 uppercase mb-1">Location</label>
                    <input
                      type="text"
                      required
                      value={profileForm.location}
                      onChange={(e) => setProfileForm({ ...profileForm, location: e.target.value })}
                      className="w-full px-4 py-3 bg-warm-50 border border-warm-200 rounded-xl text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isProcessing}
                    className="px-6 py-3 bg-[#FF5A1F] text-white text-sm font-bold rounded-2xl cursor-pointer"
                  >
                    Save Changes
                  </button>
                </form>
              </div>
            )}
          </>
        )}

        {/* Menu Add/Edit Modal */}
        {isMenuModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl">
              <h3 className="text-lg font-bold text-[#14171B]">
                {editingItem ? 'Edit Menu Item' : 'Add Menu Item'}
              </h3>
              <form onSubmit={handleSaveMenuItem} className="space-y-4">
                <input
                  type="text"
                  required
                  value={menuForm.name}
                  onChange={(e) => setMenuForm({ ...menuForm, name: e.target.value })}
                  placeholder="Dish name"
                  className="w-full px-4 py-3 bg-warm-50 border border-warm-200 rounded-xl text-sm"
                />
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={menuForm.price}
                  onChange={(e) => setMenuForm({ ...menuForm, price: Number(e.target.value) })}
                  placeholder="Price"
                  className="w-full px-4 py-3 bg-warm-50 border border-warm-200 rounded-xl text-sm"
                />
                <label className="flex items-center gap-2 text-xs font-semibold text-[#14171B]">
                  <input
                    type="checkbox"
                    checked={menuForm.available ?? true}
                    onChange={(e) => setMenuForm({ ...menuForm, available: e.target.checked })}
                  />
                  <span>Item currently available for ordering</span>
                </label>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsMenuModalOpen(false)}
                    className="px-4 py-2 bg-warm-100 text-xs font-bold rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isProcessing}
                    className="px-5 py-2 bg-[#FF5A1F] text-white text-xs font-bold rounded-xl cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
