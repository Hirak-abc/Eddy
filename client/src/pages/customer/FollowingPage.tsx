import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Heart, QrCode, Sparkles } from 'lucide-react';
import { FeedFlyerCard } from '@/components/customer/FeedFlyerCard';
import { ShopAvatar } from '@/components/customer/ShopAvatar';
import { ROUTES } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { engagementService, type CustomerFeed } from '@/services/engagement.service';

/** Placeholder card shown while the feed loads. */
const FeedSkeleton = () => (
  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white" aria-hidden="true">
    <div className="flex items-center gap-2.5 px-4 py-3">
      <span className="h-9 w-9 animate-pulse rounded-full bg-slate-200" />
      <span className="h-3 w-32 animate-pulse rounded bg-slate-200" />
    </div>
    <div className="aspect-[9/16] animate-pulse bg-slate-100" />
    <div className="space-y-2 px-4 py-3.5">
      <span className="block h-3 w-2/3 animate-pulse rounded bg-slate-200" />
      <span className="block h-3 w-full animate-pulse rounded bg-slate-100" />
    </div>
  </div>
);

interface ShopBubbleProps {
  label: string;
  selected: boolean;
  onSelect: () => void;
  children: React.ReactNode;
}

/** Story-style round shop button; the ring shows which shop is selected. */
const ShopBubble = ({ label, selected, onSelect, children }: ShopBubbleProps) => (
  <button
    type="button"
    onClick={onSelect}
    aria-pressed={selected}
    className="group flex w-[4.5rem] shrink-0 flex-col items-center gap-1.5"
  >
    <span
      className={cn(
        'rounded-full p-[3px] transition-colors',
        selected ? 'bg-gradient-to-tr from-brand-700 to-brand-400' : 'bg-slate-200 group-hover:bg-slate-300',
      )}
    >
      <span className="block rounded-full bg-white p-[2px]">{children}</span>
    </span>
    <span className={cn('w-full truncate text-center text-xs', selected ? 'font-bold text-slate-900' : 'font-medium text-slate-600')}>
      {label}
    </span>
  </button>
);

/** Feed of flyers from the shops the customer follows, newest first. */
export const FollowingPage = () => {
  const [feed, setFeed] = useState<CustomerFeed | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [shopFilter, setShopFilter] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    engagementService.getFeed().then((response) => {
      if (cancelled) return;
      if (response.success && response.data) setFeed(response.data);
      else setError(response.error?.message ?? 'Could not load your feed.');
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const flyers = feed
    ? feed.flyers.filter((flyer) => !shopFilter || flyer.businessId === shopFilter)
    : [];
  const filteredShop = feed?.shops.find((shop) => shop.id === shopFilter);
  const hasShops = Boolean(feed && feed.shops.length > 0);

  return (
    <div className="mx-auto w-full max-w-[440px] space-y-5 pb-10">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Following</h1>
        <p className="text-sm text-slate-500">Latest flyers from shops you follow</p>
      </header>

      {error && (
        <p className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">{error}</p>
      )}

      {feed && !hasShops && (
        <div className="flex flex-col items-center gap-3 rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-600">
            <Heart size={24} />
          </span>
          <p className="text-lg font-bold text-slate-900">You're not following any shops yet</p>
          <p className="text-sm text-slate-500">Scan a shop's QR or open its link, then tap Follow to see its flyers here.</p>
          <Link
            to={ROUTES.CUSTOMER_SCAN}
            className="mt-1 inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-700"
          >
            <QrCode size={16} /> Scan a QR
          </Link>
        </div>
      )}

      {feed && hasShops && (
        <nav aria-label="Filter by shop" className="rounded-2xl border border-slate-200 bg-white px-3 pb-2 pt-3 shadow-sm">
          <div className="flex gap-1 overflow-x-auto pb-1">
            <ShopBubble label="All" selected={shopFilter === null} onSelect={() => setShopFilter(null)}>
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                <Heart size={20} />
              </span>
            </ShopBubble>
            {feed.shops.map((shop) => (
              <ShopBubble
                key={shop.id}
                label={shop.name}
                selected={shopFilter === shop.id}
                onSelect={() => setShopFilter(shop.id)}
              >
                <ShopAvatar name={shop.name} size="lg" className="ring-0" />
              </ShopBubble>
            ))}
          </div>
          {filteredShop && (
            <Link
              to={`/shop/${encodeURIComponent(filteredShop.id)}`}
              className="mt-1 flex items-center justify-between border-t border-slate-100 px-1 pt-2 text-sm"
            >
              <span className="min-w-0 truncate text-slate-600">
                <span className="font-semibold text-slate-900">{filteredShop.name}</span>
                {filteredShop.category && ` · ${filteredShop.category}`}
              </span>
              <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-brand-600">
                Open shop <ChevronRight size={15} />
              </span>
            </Link>
          )}
        </nav>
      )}

      {(!feed && !error) || hasShops ? (
        <section className="space-y-5">
          {!feed ? (
            <FeedSkeleton />
          ) : flyers.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <Sparkles size={22} className="text-brand-500" />
              <p className="font-bold text-slate-900">No flyers yet</p>
              <p className="text-sm text-slate-500">
                {filteredShop
                  ? `${filteredShop.name} hasn't shared a flyer yet. Check back soon.`
                  : 'New flyers from shops you follow will show up here.'}
              </p>
            </div>
          ) : (
            flyers.map((flyer) => <FeedFlyerCard key={flyer.id} flyer={flyer} />)
          )}
        </section>
      ) : null}
    </div>
  );
};
