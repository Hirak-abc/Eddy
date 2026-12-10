import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { QrCode, Sparkles, Search, Wallet, ChevronRight, Flame, Loader2, MapPin, Store } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { useCustomerStreak } from '@/hooks/useCustomerStreak';
import { useCustomerWallet } from '@/hooks/useCustomerWallet';
import { businessService, type ShopSummary } from '@/services/business.service';

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

export const HomePage = () => {
  const { wallet, isLoading, error } = useCustomerWallet();
  const { streak } = useCustomerStreak();
  const [shops, setShops] = useState<ShopSummary[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    businessService.getActiveShops().then((response) => {
      if (!cancelled) setShops(response.success && response.data ? response.data : []);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  const streakDays = streak?.currentStreak ?? 0;
  const streakLabel = !streak
    ? 'Daily scan streak'
    : streakDays === 0
      ? 'Start your streak today'
      : streak.scannedToday
        ? `${streakDays}-day streak · counted today`
        : `${streakDays}-day streak · scan today to keep it`;
  const balanceLabel = isLoading ? '…' : wallet?.balance ?? '—';
  const quickActions = [
    { label: 'Scan QR', detail: 'Earn coins', icon: QrCode, to: '/customer/scan', color: 'bg-brand-600 text-white' },
    { label: 'Spin & Win', detail: 'Try luck', icon: Sparkles, to: '/customer/spin-wheel', color: 'bg-brand-100 text-brand-600' },
    { label: 'Discover', detail: 'Find shops', icon: Search, to: '/customer/discover', color: 'bg-brand-100 text-brand-600' },
    { label: 'Wallet', detail: `${balanceLabel} coins`, icon: Wallet, to: '/customer/wallet', color: 'bg-brand-100 text-brand-600' },
  ];

  return (
  <div className="space-y-6">
    {/* Hero */}
    <div className="relative overflow-hidden rounded-3xl bg-brand-700 p-8 text-white shadow-2xl sm:p-10">
      <img
        src="https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=1200&q=80"
        alt=""
        aria-hidden
        className="absolute inset-0 h-full w-full object-cover opacity-30"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-brand-800 via-brand-700/75 to-transparent" />
      <div className="relative z-10 max-w-xl space-y-4">
        <Link
          to="/customer/streak"
          className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white ring-1 ring-white/25 transition-colors hover:bg-white/25"
        >
          <Flame size={13} />
          {streakLabel}
        </Link>
        <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
          {greeting()}, welcome back!
        </h1>
        <p className="text-brand-100">
          {error ? 'Your wallet balance is currently unavailable.' : (
            <>You have <span className="font-bold text-white">{balanceLabel} coins</span>{!isLoading && wallet ? ` (≈ ₹${wallet.balance})` : ''}.</>
          )}
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <Link
            to="/customer/scan"
            className="inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-2.5 font-bold text-brand-700 shadow-lg transition-colors hover:bg-brand-50"
          >
            <QrCode size={18} /> Scan QR
          </Link>
          <Link
            to="/customer/discover"
            className="inline-flex items-center gap-2 rounded-2xl bg-white/10 px-5 py-2.5 font-bold text-white ring-1 ring-white/20 backdrop-blur transition-colors hover:bg-white/15"
          >
            Explore shops
          </Link>
        </div>
      </div>
    </div>

    {/* Quick actions */}
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {quickActions.map((action) => (
        <Link key={action.label} to={action.to}>
          <Card className="transition-all hover:-translate-y-0.5 hover:shadow-lg">
            <CardContent className="flex items-center gap-3 p-4">
              <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${action.color}`}>
                <action.icon size={20} />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900">{action.label}</p>
                <p className="text-xs text-slate-500">{action.detail}</p>
              </div>
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>

    {/* Nearby shops */}
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900">Shops on Eddy</h2>
        <Link
          to="/customer/following"
          className="inline-flex items-center gap-1 text-sm font-bold text-brand-600 hover:text-brand-700"
        >
          Your feed <ChevronRight size={16} />
        </Link>
      </div>
      {shops === null ? (
        <div className="flex justify-center py-8 text-slate-400">
          <Loader2 size={22} className="animate-spin" />
        </div>
      ) : shops.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
          No shops on Eddy yet. Scan a shop's QR to get started.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-3">
          {shops.slice(0, 3).map((shop) => (
            <Link key={shop.businessId} to={`/shop/${encodeURIComponent(shop.businessId)}`}>
              <Card className="h-full transition-colors hover:border-brand-200">
                <CardContent className="flex items-center gap-3 p-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                    <Store size={20} />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">{shop.name}</p>
                    <p className="truncate text-xs text-slate-500">{shop.category}</p>
                    <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate-400">
                      <MapPin size={11} className="shrink-0" />
                      <span className="truncate">{shop.address}</span>
                    </p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  </div>
  );
};
