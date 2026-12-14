import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Loader2, QrCode } from 'lucide-react';
import { FeedFlyerCard } from '@/components/customer/FeedFlyerCard';
import { cn } from '@/lib/utils';
import { engagementService, type CustomerFeed } from '@/services/engagement.service';

/** Minimal feed: flyers from the shops the customer follows, newest first. */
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

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Following</h1>

      {!feed && !error && (
        <div className="flex justify-center py-20 text-slate-400">
          <Loader2 size={26} className="animate-spin" />
        </div>
      )}

      {error && (
        <p className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">{error}</p>
      )}

      {feed && feed.shops.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
            <Heart size={22} />
          </span>
          <p className="font-bold text-slate-900">You're not following any shops yet</p>
          <p className="text-sm text-slate-500">Scan a shop's QR or open its link, then tap Follow to see its flyers here.</p>
          <Link
            to="/customer/scan"
            className="mt-1 inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-700"
          >
            <QrCode size={16} /> Scan a QR
          </Link>
        </div>
      )}

      {feed && feed.shops.length > 0 && (
        <>
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {[{ id: null, name: 'All' }, ...feed.shops].map((shop) => (
              <button
                key={shop.id ?? 'all'}
                type="button"
                onClick={() => setShopFilter(shop.id)}
                className={cn(
                  'shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors',
                  shopFilter === shop.id
                    ? 'bg-brand-600 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50',
                )}
              >
                {shop.name}
              </button>
            ))}
          </div>

          {flyers.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No flyers yet. New flyers from shops you follow will show up here.
            </p>
          ) : (
            <div className="mx-auto w-full max-w-[400px] space-y-4">
              {flyers.map((flyer) => (
                <FeedFlyerCard key={flyer.id} flyer={flyer} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};
