import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Camera,
  CheckCircle2,
  AlertCircle,
  MapPin,
  Phone,
  Mail,
  User,
  Save,
  ShieldCheck,
  ChefHat,
  Bike,
  Shield,
  Clock,
  FileBadge,
  Navigation,
  Building2,
  Home,
  Briefcase,
  ArrowLeft,
  Power,
} from 'lucide-react';
import { useAuth, getDefaultRouteForRole, ROLE_META } from '../context/AuthContext';
import { orderService } from '../services/orderService';
import { restaurantService } from '../services/restaurantService';
import { authService } from '../services/authService';
import { formatCurrency } from '../utils/formatters';

const AVATAR_PRESETS = [
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=240&q=80',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=240&q=80',
  'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&w=240&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=240&q=80',
];

export const RoleProfilePage: React.FC = () => {
  const { user, role, updateProfile } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    city: '',
    avatarUrl: '',
    addressLabel: 'Home',
    address: '',
    deliveryInstructions: '',
    businessName: '',
    businessAddress: '',
    cuisineType: '',
    openingHours: '',
    fssaiLicense: '',
    vehicleInfo: '',
    licenseNumber: '',
    serviceZone: '',
    emergencyContact: '',
    department: '',
    available: true,
  });

  const [stats, setStats] = useState<{ label: string; value: string }[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    if (!user) return;
    setForm({
      fullName: user.fullName || '',
      phone: user.phone || '',
      city: user.city || 'Bengaluru',
      avatarUrl: user.avatarUrl || '',
      addressLabel: user.addressLabel || 'Home',
      address: user.address || '',
      deliveryInstructions: user.deliveryInstructions || '',
      businessName: user.businessName || '',
      businessAddress: user.businessAddress || '',
      cuisineType: user.cuisineType || '',
      openingHours: user.openingHours || '',
      fssaiLicense: user.fssaiLicense || '',
      vehicleInfo: user.vehicleInfo || '',
      licenseNumber: user.licenseNumber || '',
      serviceZone: user.serviceZone || '',
      emergencyContact: user.emergencyContact || '',
      department: user.department || '',
      available: user.available ?? true,
    });
  }, [user]);

  useEffect(() => {
    if (!user || !role) return;
    (async () => {
      try {
        if (role === 'CUSTOMER') {
          const orders = await orderService.listOrdersByUser(user.userId);
          const spent = orders.reduce((s, o) => s + Number(o.totalAmount || 0), 0);
          const active = orders.filter((o) => !['DELIVERED', 'REJECTED'].includes(o.status.toUpperCase())).length;
          setStats([
            { label: 'Orders Placed', value: String(orders.length) },
            { label: 'Active Orders', value: String(active) },
            { label: 'Total Spent', value: formatCurrency(spent) },
          ]);
        } else if (role === 'RESTAURANT') {
          if (user.restaurantId) {
            const [rest, menu, orders] = await Promise.all([
              restaurantService.getRestaurant(user.restaurantId),
              restaurantService.listMenu(user.restaurantId),
              orderService.listOrdersByRestaurant(user.restaurantId),
            ]);
            const rev = orders
              .filter((o) => o.status.toUpperCase() !== 'REJECTED')
              .reduce((s, o) => s + Number(o.totalAmount || 0), 0);
            setForm((prev) => ({
              ...prev,
              businessName: prev.businessName || rest.name,
              businessAddress: prev.businessAddress || rest.location,
            }));
            setStats([
              { label: 'Menu Dishes', value: String(menu.length) },
              { label: 'Total Orders', value: String(orders.length) },
              { label: 'Gross Sales', value: formatCurrency(rev) },
            ]);
          }
        } else if (role === 'DELIVERY_PARTNER') {
          const mine = await orderService.listMyDeliveries();
          const completed = mine.filter((o) => o.status.toUpperCase() === 'DELIVERED');
          const earned = completed.reduce((s, o) => s + Math.max(3.5, Number(o.totalAmount || 0) * 0.12), 0);
          setStats([
            { label: 'Deliveries Done', value: String(completed.length) },
            { label: 'Active Runs', value: String(mine.length - completed.length) },
            { label: 'Est. Earnings', value: formatCurrency(earned) },
          ]);
        } else if (role === 'ADMIN') {
          const [users, rests, orders] = await Promise.all([
            authService.listUsers(),
            restaurantService.listRestaurants(),
            orderService.listOrders(),
          ]);
          setStats([
            { label: 'Total Users', value: String(users.length) },
            { label: 'Restaurants', value: String(rests.length) },
            { label: 'Total Orders', value: String(orders.length) },
          ]);
        }
      } catch {
        // leave stats empty if transient error
      }
    })();
  }, [user, role]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const size = 200;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const minDim = Math.min(img.width, img.height);
        const sx = (img.width - minDim) / 2;
        const sy = (img.height - minDim) / 2;
        ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
        setForm((prev) => ({ ...prev, avatarUrl: canvas.toDataURL('image/jpeg', 0.8) }));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setBanner(null);
    try {
      await updateProfile({
        fullName: form.fullName,
        phone: form.phone,
        city: form.city,
        avatarUrl: form.avatarUrl,
        addressLabel: form.addressLabel,
        address: form.address,
        deliveryInstructions: form.deliveryInstructions,
        businessName: form.businessName,
        businessAddress: form.businessAddress,
        cuisineType: form.cuisineType,
        openingHours: form.openingHours,
        fssaiLicense: form.fssaiLicense,
        vehicleInfo: form.vehicleInfo,
        licenseNumber: form.licenseNumber,
        serviceZone: form.serviceZone,
        emergencyContact: form.emergencyContact,
        department: form.department,
        available: form.available,
      });

      if (role === 'RESTAURANT' && user?.restaurantId && form.businessName && form.businessAddress) {
        await restaurantService.updateRestaurant(user.restaurantId, {
          name: form.businessName,
          location: form.businessAddress,
        });
      }

      setBanner({ type: 'success', message: 'Profile details saved to QuickBite Auth Service.' });
    } catch (err: unknown) {
      setBanner({ type: 'error', message: (err as Error)?.message || 'Failed to update profile.' });
    } finally {
      setIsSaving(false);
    }
  };

  if (!user || !role) return null;

  const displayName = form.fullName || form.businessName || user.email.split('@')[0];
  const initials = displayName
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const RoleIcon =
    role === 'RESTAURANT' ? ChefHat : role === 'DELIVERY_PARTNER' ? Bike : role === 'ADMIN' ? Shield : User;

  return (
    <div className="pt-28 pb-20 min-h-screen bg-[#FAF8F5]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Back Link */}
        <div className="flex items-center justify-between">
          <Link
            to={getDefaultRouteForRole(role)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-charcoal-700 hover:text-[#FF5A1F]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to {ROLE_META[role].shortLabel} Dashboard</span>
          </Link>
          <span className="text-[11px] font-mono text-charcoal-600">Account #{user.userId}</span>
        </div>

        {/* Zomato-style Profile Banner Card */}
        <div className="bg-white rounded-4xl border border-warm-200 shadow-card overflow-hidden">
          <div className="h-28 sm:h-32 bg-gradient-to-r from-[#14171B] via-charcoal-800 to-[#FF5A1F]" />
          <div className="px-6 sm:px-8 pb-6 -mt-12 sm:-mt-14 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex items-end gap-4">
              <div className="relative">
                {form.avatarUrl ? (
                  <img
                    src={form.avatarUrl}
                    alt={displayName}
                    className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl object-cover border-4 border-white shadow-lg bg-warm-100"
                  />
                ) : (
                  <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl border-4 border-white shadow-lg bg-[#FF5A1F] text-white flex items-center justify-center text-2xl sm:text-3xl font-black">
                    {initials}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Upload profile photo"
                  className="absolute -bottom-1 -right-1 w-9 h-9 rounded-2xl bg-[#14171B] text-white border-2 border-white flex items-center justify-center hover:bg-[#FF5A1F] transition-colors shadow-md cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </div>

              <div className="pb-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-black font-editorial text-[#14171B]">
                    {displayName}
                  </h1>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-tangerine-50 text-[#FF5A1F] border border-tangerine-200 text-[11px] font-bold">
                    <RoleIcon className="w-3 h-3" />
                    <span>{ROLE_META[role].label}</span>
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-charcoal-600">
                  <span className="inline-flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5" />
                    {user.email}
                  </span>
                  {form.city && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#FF5A1F]" />
                      {form.city}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 text-[#22C55E] font-bold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {user.approvalStatus || 'APPROVED'}
                  </span>
                </div>
              </div>
            </div>

            {role === 'DELIVERY_PARTNER' && (
              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, available: !prev.available }))}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-bold border cursor-pointer ${
                  form.available
                    ? 'bg-[#22C55E] text-white border-emerald-600'
                    : 'bg-charcoal-900 text-warm-200 border-charcoal-700'
                }`}
              >
                <Power className="w-4 h-4" />
                <span>{form.available ? 'ONLINE Duty' : 'OFFLINE'}</span>
              </button>
            )}
          </div>

          {/* Live Role Stats Bar */}
          {stats.length > 0 && (
            <div className="grid grid-cols-3 border-t border-warm-100 bg-[#FAF8F5]/70 divide-x divide-warm-200">
              {stats.map((s) => (
                <div key={s.label} className="p-4 text-center">
                  <div className="text-lg sm:text-xl font-black text-[#14171B]">{s.value}</div>
                  <div className="text-[11px] font-semibold text-charcoal-600 uppercase tracking-wider">
                    {s.label}
                  </div>
                </div>
              ))}
            </div>
          )}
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

        <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Photo Picker & Basic Identity */}
          <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-warm-200 shadow-card space-y-5">
            <h2 className="text-base font-bold text-[#14171B]">Profile Photo &amp; Contact</h2>

            <div className="space-y-2">
              <div className="text-[11px] font-bold text-charcoal-600 uppercase">Quick Avatar Presets</div>
              <div className="flex items-center gap-2.5">
                {AVATAR_PRESETS.map((url) => (
                  <button
                    key={url}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, avatarUrl: url }))}
                    className={`w-11 h-11 rounded-2xl overflow-hidden border-2 transition-all cursor-pointer ${
                      form.avatarUrl === url ? 'border-[#FF5A1F] scale-105' : 'border-warm-200'
                    }`}
                  >
                    <img src={url} alt="Avatar preset" className="w-full h-full object-cover" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-2 rounded-xl bg-warm-100 hover:bg-warm-200 text-[11px] font-bold text-[#14171B] cursor-pointer"
                >
                  Upload
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-charcoal-700 uppercase mb-1">Full Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-charcoal-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="Your full name"
                  className="w-full pl-10 pr-3 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-charcoal-700 uppercase mb-1">Phone Number</label>
              <div className="relative">
                <Phone className="w-4 h-4 text-charcoal-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  className="w-full pl-10 pr-3 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-charcoal-700 uppercase mb-1">City</label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-charcoal-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="Bengaluru"
                  className="w-full pl-10 pr-3 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-sm"
                />
              </div>
            </div>
          </div>

          {/* Right: Role-Specific Profile Details */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-warm-200 shadow-card space-y-5">
            {role === 'CUSTOMER' && (
              <>
                <h2 className="text-base font-bold text-[#14171B]">Saved Delivery Address &amp; Preferences</h2>

                <div>
                  <label className="block text-xs font-bold text-charcoal-700 uppercase mb-1.5">Address Tag</label>
                  <div className="flex gap-2">
                    {[
                      { label: 'Home', icon: Home },
                      { label: 'Work', icon: Briefcase },
                      { label: 'Other', icon: MapPin },
                    ].map(({ label, icon: Icon }) => (
                      <button
                        key={label}
                        type="button"
                        onClick={() => setForm({ ...form, addressLabel: label })}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                          form.addressLabel === label
                            ? 'bg-[#14171B] text-white border-[#14171B]'
                            : 'bg-warm-50 text-charcoal-700 border-warm-200'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-charcoal-700 uppercase mb-1">
                    Complete Delivery Address
                  </label>
                  <textarea
                    rows={2}
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="House/Flat No, Street, Landmark, Pincode"
                    className="w-full px-4 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-charcoal-700 uppercase mb-1">
                    Rider Delivery Instructions
                  </label>
                  <input
                    type="text"
                    value={form.deliveryInstructions}
                    onChange={(e) => setForm({ ...form, deliveryInstructions: e.target.value })}
                    placeholder="e.g. Leave at door, call upon arrival"
                    className="w-full px-4 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-sm"
                  />
                </div>
              </>
            )}

            {role === 'RESTAURANT' && (
              <>
                <h2 className="text-base font-bold text-[#14171B]">Restaurant &amp; Kitchen Profile</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-charcoal-700 uppercase mb-1">Restaurant Name</label>
                    <div className="relative">
                      <Building2 className="w-4 h-4 text-charcoal-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={form.businessName}
                        onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                        className="w-full pl-10 pr-3 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-charcoal-700 uppercase mb-1">Cuisine Specialty</label>
                    <input
                      type="text"
                      value={form.cuisineType}
                      onChange={(e) => setForm({ ...form, cuisineType: e.target.value })}
                      placeholder="e.g. North Indian & Mughlai"
                      className="w-full px-4 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-charcoal-700 uppercase mb-1">Kitchen Address</label>
                  <input
                    type="text"
                    value={form.businessAddress}
                    onChange={(e) => setForm({ ...form, businessAddress: e.target.value })}
                    className="w-full px-4 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-charcoal-700 uppercase mb-1">Opening Hours</label>
                    <div className="relative">
                      <Clock className="w-4 h-4 text-charcoal-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={form.openingHours}
                        onChange={(e) => setForm({ ...form, openingHours: e.target.value })}
                        placeholder="11:00 AM - 11:30 PM"
                        className="w-full pl-10 pr-3 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-charcoal-700 uppercase mb-1">FSSAI / Food License</label>
                    <div className="relative">
                      <FileBadge className="w-4 h-4 text-charcoal-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={form.fssaiLicense}
                        onChange={(e) => setForm({ ...form, fssaiLicense: e.target.value })}
                        placeholder="FSSAI-1122334455"
                        className="w-full pl-10 pr-3 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-sm"
                      />
                    </div>
                  </div>
                </div>
              </>
            )}

            {role === 'DELIVERY_PARTNER' && (
              <>
                <h2 className="text-base font-bold text-[#14171B]">Rider Fleet &amp; Zone Details</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-charcoal-700 uppercase mb-1">Vehicle &amp; Plate</label>
                    <div className="relative">
                      <Bike className="w-4 h-4 text-charcoal-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={form.vehicleInfo}
                        onChange={(e) => setForm({ ...form, vehicleInfo: e.target.value })}
                        className="w-full pl-10 pr-3 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-charcoal-700 uppercase mb-1">Driving License No.</label>
                    <div className="relative">
                      <FileBadge className="w-4 h-4 text-charcoal-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={form.licenseNumber}
                        onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })}
                        placeholder="DL-KA01-2024-8891"
                        className="w-full pl-10 pr-3 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-sm"
                      />
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-charcoal-700 uppercase mb-1">Assigned Service Zone</label>
                    <div className="relative">
                      <Navigation className="w-4 h-4 text-charcoal-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={form.serviceZone}
                        onChange={(e) => setForm({ ...form, serviceZone: e.target.value })}
                        placeholder="Indiranagar & Koramangala"
                        className="w-full pl-10 pr-3 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-charcoal-700 uppercase mb-1">Emergency Contact</label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-charcoal-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={form.emergencyContact}
                        onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })}
                        placeholder="+91 99000 11223"
                        className="w-full pl-10 pr-3 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-sm"
                      />
                    </div>
                  </div>
                </div>
              </>
            )}

            {role === 'ADMIN' && (
              <>
                <h2 className="text-base font-bold text-[#14171B]">Administrator Credentials &amp; Scope</h2>
                <div>
                  <label className="block text-xs font-bold text-charcoal-700 uppercase mb-1">Department / Role Title</label>
                  <input
                    type="text"
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    placeholder="Platform Operations & Trust"
                    className="w-full px-4 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-sm"
                  />
                </div>
                <div className="p-4 rounded-2xl bg-warm-50 border border-warm-200 text-xs text-charcoal-700 space-y-1">
                  <div className="font-bold text-[#14171B]">Active RBAC Privileges</div>
                  <p>Partner Approvals · User Oversight · All Orders · Payment Transactions · Gateway JWT Policy</p>
                </div>
              </>
            )}

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#FF5A1F] hover:bg-tangerine-600 disabled:opacity-60 text-white text-sm font-bold rounded-2xl shadow-glow-tangerine cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{isSaving ? 'Saving Profile...' : 'Save Profile'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

