import { Link } from 'react-router-dom';
import { ShopAvatar } from '@/components/customer/ShopAvatar';
import { formatRelativeTime } from '@/lib/utils';
import type { FeedFlyer } from '@/services/engagement.service';

interface FeedFlyerCardProps {
  flyer: FeedFlyer;
  /** Hide the shop row when the card already sits on that shop's page. */
  showShop?: boolean;
}

export const FeedFlyerCard = ({ flyer, showShop = true }: FeedFlyerCardProps) => (
  <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
    {showShop && (
      <Link
        to={`/shop/${encodeURIComponent(flyer.businessId)}`}
        className="flex items-center gap-2.5 px-4 py-3 hover:bg-slate-50"
      >
        <ShopAvatar name={flyer.businessName} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-bold text-slate-900">{flyer.businessName}</span>
          <span className="block text-xs text-slate-400">{formatRelativeTime(flyer.createdAt)}</span>
        </span>
        <span className="shrink-0 rounded-full border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
          View shop
        </span>
      </Link>
    )}
    {/* Reels-shaped 9:16 frame; the whole flyer stays visible so offer codes are never cropped. */}
    <a href={flyer.imageUrl} target="_blank" rel="noreferrer" className="block aspect-[9/16] bg-slate-950">
      <img src={flyer.imageUrl} alt={flyer.title} loading="lazy" className="h-full w-full object-contain" />
    </a>
    <div className="space-y-1.5 px-4 py-3.5">
      <p className="text-sm font-bold text-slate-900">{flyer.title}</p>
      {flyer.caption && <p className="line-clamp-3 text-sm leading-relaxed text-slate-600">{flyer.caption}</p>}
      {flyer.hashtags.length > 0 && (
        <p className="line-clamp-1 text-xs font-medium text-brand-600">{flyer.hashtags.slice(0, 4).join(' ')}</p>
      )}
      {!showShop && <p className="text-xs text-slate-400">{formatRelativeTime(flyer.createdAt)}</p>}
    </div>
  </article>
);
