import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Clock, Link2, Loader2, MapPin, QrCode, Store, Users } from 'lucide-react';
import { FeedFlyerCard } from '@/components/customer/FeedFlyerCard';
import { FollowButton } from '@/components/customer/FollowButton';
import { useAuth } from '@/hooks/useAuth';
import { useApplyColorMode } from '@/hooks/useColorMode';
import { MAX_DAILY_SCANS_PER_SHOP } from '@/lib/constants';
import { describeHours } from '@/lib/openingHours';
import { engagementService, shopUrl, type PublicShop } from '@/services/engagement.service';

type LoadState =
  | { status: 'loading' }
  | { status: 'missing' }
  | { status: 'error'; message: string }
  | { status: 'ready'; shop: PublicShop };

const followerLabel = (count: number) => `${count} ${count === 1 ? 'follower' : 'followers'}`;

/** A shop's own public page: /shop/:businessId. */
export const ShopEnvironmentPage = () => {
  const { businessId } = useParams<{ businessId?: string }>();
  const { isSignedIn, userRole } = useAuth();
  useApplyColorMode();
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [copied, setCopied] = useState(false);
  const backTo = isSignedIn && userRole === 'CUSTOMER' ? '/customer/home' : '/';

  useEffect(() => {
    if (!businessId) {
      setState({ status: 'missing' });
      return;
    }
    let cancelled = false;
    setState({ status: 'loading' });
    engagementService.getShop(businessId).then((response) => {
      if (cancelled) return;
      if (response.success && response.data) {
        setState({ status: 'ready', shop: response.data.shop });
      } else if (response.error?.code === 'SHOP_NOT_FOUND' || response.error?.code === 'VALIDATION_ERROR') {
        setState({ status: 'missing' });
      } else {
        setState({ status: 'error', message: response.error?.message ?? 'Could not load this shop.' });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [businessId]);

  const handleCopyLink = async (id: string) => {
    try {
      await navigator.clipboard.writeText(shopUrl(id));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="theme-customer min-h-screen bg-background">
      <div className="mx-auto max-w-2xl space-y-5 p-4 sm:p-6">
        <Link
          to={backTo}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft size={16} />
          Back
        </Link>

        {state.status === 'loading' && (
          <div className="flex justify-center py-24 text-slate-400">
            <Loader2 size={28} className="animate-spin" />
          </div>
        )}

        {(state.status === 'missing' || state.status === 'error') && (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white p-12 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <Store size={26} />
            </span>
            <p className="font-bold text-slate-800">
              {state.status === 'missing' ? 'Shop not found' : 'Something went wrong'}
            </p>
            <p className="text-sm text-slate-500">
              {state.status === 'missing'
                ? 'This link is incorrect or the shop is no longer on Eddy.'
                : state.message}
            </p>
          </div>
        )}

        {state.status === 'ready' && (
          <>
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="relative h-40 bg-brand-700 sm:h-56">
                {state.shop.openNow !== null && (
                  <span
                    className={`absolute right-3 top-3 rounded-full px-3 py-1 text-xs font-bold text-white shadow ${
                      state.shop.openNow ? 'bg-emerald-600' : 'bg-slate-900/80'
                    }`}
                  >
                    {state.shop.openNow ? 'Open now' : 'Closed now'}
                  </span>
                )}
                {state.shop.photoUrl ? (
                  <img src={state.shop.photoUrl} alt={state.shop.name} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-brand-200">
                    <Store size={44} />
                  </div>
                )}
              </div>
              <div className="space-y-4 p-5">
                <div>
                  <h1 className="text-2xl font-bold text-slate-900">{state.shop.name}</h1>
                  <p className="mt-1 text-sm font-medium text-slate-600">{state.shop.category}</p>
                  <p className="mt-1 flex items-start gap-1.5 text-sm text-slate-500">
                    <MapPin size={14} className="mt-0.5 shrink-0" />
                    {state.shop.address}
                  </p>
                  {state.shop.openingHours && (
                    <p className="mt-1 flex items-start gap-1.5 text-sm text-slate-500">
                      <Clock size={14} className="mt-0.5 shrink-0" />
                      {describeHours(state.shop.openingHours)}
                    </p>
                  )}
                  <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-slate-700">
                    <Users size={15} className="text-brand-600" />
                    {followerLabel(state.shop.followerCount)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <FollowButton
                    businessId={state.shop.id}
                    shopName={state.shop.name}
                    source="LINK"
                    onChange={({ followerCount }) =>
                      setState((current) =>
                        current.status === 'ready'
                          ? { ...current, shop: { ...current.shop, followerCount } }
                          : current,
                      )
                    }
                  />
                  <button
                    type="button"
                    onClick={() => handleCopyLink(state.shop.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
                  >
                    {copied ? <Check size={16} /> : <Link2 size={16} />}
                    {copied ? 'Link copied' : 'Share shop'}
                  </button>
                </div>
                <p className="flex items-center gap-2 rounded-xl bg-brand-50 px-3 py-2.5 text-xs font-medium text-brand-800">
                  <QrCode size={15} className="shrink-0" />
                  Scan the Eddy QR at the shop to earn coins and spin. Up to {MAX_DAILY_SCANS_PER_SHOP} scans a day here.
                </p>
              </div>
            </section>

            <section className="space-y-3">
              <h2 className="text-base font-bold text-slate-900">Latest flyers</h2>
              {state.shop.flyers.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                  No flyers yet. Follow the shop to see new ones in your feed.
                </p>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {state.shop.flyers.map((flyer) => (
                    <FeedFlyerCard key={flyer.id} flyer={flyer} showShop={false} />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
};
