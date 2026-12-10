import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, QrCode, Star } from 'lucide-react';
import { formatRelativeTime } from '@/lib/utils';
import { reviewService, type CustomerReview } from '@/services/review.service';

const Stars = ({ rating }: { rating: number }) => (
  <span className="inline-flex gap-0.5" aria-label={`${rating} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map((star) => (
      <Star
        key={star}
        size={14}
        className={star <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}
      />
    ))}
  </span>
);

/** The reviews this customer has left after spinning at a shop. */
export const ReviewRatingPage = () => {
  const [reviews, setReviews] = useState<CustomerReview[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    reviewService.listMine().then((response) => {
      if (cancelled) return;
      if (response.success && response.data) setReviews(response.data.reviews);
      else setError(response.error?.message ?? 'Could not load your reviews.');
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My reviews</h1>
        <p className="mt-1 text-sm text-slate-500">You can review a shop after you scan its QR and spin.</p>
      </div>

      {!reviews && !error && (
        <div className="flex justify-center py-20 text-slate-400">
          <Loader2 size={26} className="animate-spin" />
        </div>
      )}

      {error && (
        <p className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">{error}</p>
      )}

      {reviews && reviews.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
            <Star size={22} />
          </span>
          <p className="font-bold text-slate-900">No reviews yet</p>
          <p className="text-sm text-slate-500">After your next spin, you'll be asked if you want to review the shop.</p>
          <Link
            to="/customer/scan"
            className="mt-1 inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-700"
          >
            <QrCode size={16} /> Scan a QR
          </Link>
        </div>
      )}

      {reviews && reviews.length > 0 && (
        <ul className="space-y-3">
          {reviews.map((review) => (
            <li key={review.id} className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-start justify-between gap-3">
                <Link
                  to={`/shop/${encodeURIComponent(review.businessId)}`}
                  className="min-w-0 truncate text-sm font-bold text-slate-900 hover:text-brand-700"
                >
                  {review.businessName}
                </Link>
                <span className="shrink-0 text-xs text-slate-400">{formatRelativeTime(review.createdAt)}</span>
              </div>
              <div className="mt-1">
                <Stars rating={review.rating} />
              </div>
              {review.comment && <p className="mt-2 text-sm text-slate-600">{review.comment}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
