import { Link } from 'react-router-dom';
import { Store } from 'lucide-react';
import { formatRelativeTime } from '@/lib/utils';
import type { FeedFlyer } from '@/services/engagement.service';

interface FeedFlyerCardProps {
  flyer: FeedFlyer;
  /** Hide the shop row when the card already sits on that shop's page. */
  showShop?: boolean;
}

export const FeedFlyerCard = ({ flyer, showShop = true }: FeedFlyerCardProps) => (
  <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
    {showShop && (
      <Link
        to={`/shop/${encodeURIComponent(flyer.businessId)}`}
        className="flex items-center gap-2.5 px-4 py-3 hover:bg-slate-50"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
          <Store size={15} />
        </span>
        <span className="min-w-0 flex-1 truncate text-sm font-bold text-slate-900">{flyer.businessName}</span>
        <span className="shrink-0 text-xs text-slate-400">{formatRelativeTime(flyer.createdAt)}</span>
      </Link>
    )}
    {/* Reels-shaped 9:16 frame; the whole flyer stays visible so offer codes are never cropped. */}
    <a href={flyer.imageUrl} target="_blank" rel="noreferrer" className="block aspect-[9/16] bg-slate-950">
      <img src={flyer.imageUrl} alt={flyer.title} loading="lazy" className="h-full w-full object-contain" />
    </a>
    <div className="space-y-1 px-4 py-3">
      <p className="text-sm font-semibold text-slate-900">{flyer.title}</p>
      {flyer.caption && <p className="line-clamp-2 text-sm text-slate-500">{flyer.caption}</p>}
      {!showShop && <p className="text-xs text-slate-400">{formatRelativeTime(flyer.createdAt)}</p>}
    </div>
  </article>
);
