import { MessageSquare, RefreshCw, Star } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { cn } from "@/lib/utils";
import { type OwnerReview, reviewService } from "@/services/review.service";

const Stars = ({ rating, size = 15 }: { rating: number; size?: number }) => (
	<span className="inline-flex gap-0.5" role="img" aria-label={`${rating} out of 5 stars`}>
		{[1, 2, 3, 4, 5].map((value) => (
			<Star
				key={value}
				size={size}
				className={value <= rating ? "fill-amber-400 text-amber-400" : "text-slate-300"}
			/>
		))}
	</span>
);

const formatDate = (iso: string) =>
	new Date(iso).toLocaleString("en-IN", {
		day: "numeric",
		month: "short",
		year: "numeric",
		hour: "numeric",
		minute: "2-digit",
	});

/** Customer reviews left after QR scans, newest first. */
export const ReviewsPage = () => {
	const [reviews, setReviews] = useState<OwnerReview[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	const load = useCallback(async () => {
		setLoading(true);
		setError(null);
		const response = await reviewService.listForOwner();
		if (response.success && response.data) {
			setReviews(response.data.reviews);
		} else {
			setError(response.error?.message ?? "Could not load reviews.");
		}
		setLoading(false);
	}, []);

	useEffect(() => {
		void load();
	}, [load]);

	const summary = useMemo(() => {
		if (reviews.length === 0) return null;
		const total = reviews.reduce((sum, review) => sum + review.rating, 0);
		const counts = [5, 4, 3, 2, 1].map((stars) => ({
			stars,
			count: reviews.filter((review) => review.rating === stars).length,
		}));
		return { average: total / reviews.length, counts };
	}, [reviews]);

	return (
		<div className="mx-auto max-w-5xl space-y-6 pb-12">
			<header className="flex flex-wrap items-end justify-between gap-3">
				<div>
					<p className="text-xs font-bold uppercase tracking-wider text-brand-600">Reviews</p>
					<h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
						Customer reviews
					</h1>
					<p className="mt-2 text-sm text-slate-500">
						Customers can review your shop after scanning your QR standee and spinning.
					</p>
				</div>
				<Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
					<RefreshCw size={14} className={cn(loading && "animate-spin")} /> Refresh
				</Button>
			</header>

			{error ? (
				<Panel>
					<p className="text-sm text-slate-600">{error}</p>
					<Button variant="outline" size="sm" className="mt-3" onClick={() => void load()}>
						Try again
					</Button>
				</Panel>
			) : loading && reviews.length === 0 ? (
				<div className="space-y-3">
					{[0, 1, 2].map((i) => (
						<div key={i} className="h-28 animate-pulse rounded-xl bg-slate-100" />
					))}
				</div>
			) : reviews.length === 0 ? (
				<div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
					<span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
						<MessageSquare size={20} />
					</span>
					<p className="font-semibold text-slate-800">No reviews yet</p>
					<p className="max-w-sm text-sm text-slate-500">
						When customers scan your QR standee and leave a review, it will appear here.
					</p>
				</div>
			) : (
				<div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
					{summary && (
						<Panel title="Overall rating" className="lg:sticky lg:top-20">
							<div className="flex items-end gap-2">
								<span className="text-4xl font-bold tracking-tight text-slate-900">
									{summary.average.toFixed(1)}
								</span>
								<span className="pb-1 text-sm text-slate-500">/ 5</span>
							</div>
							<div className="mt-1">
								<Stars rating={Math.round(summary.average)} size={18} />
							</div>
							<p className="mt-1 text-xs text-slate-500">
								{reviews.length} review{reviews.length === 1 ? "" : "s"}
							</p>
							<ul className="mt-4 space-y-1.5">
								{summary.counts.map(({ stars, count }) => (
									<li key={stars} className="flex items-center gap-2 text-xs text-slate-600">
										<span className="w-6 tabular-nums">{stars}★</span>
										<span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
											<span
												className="block h-full rounded-full bg-amber-400"
												style={{ width: `${(count / reviews.length) * 100}%` }}
											/>
										</span>
										<span className="w-6 text-right tabular-nums">{count}</span>
									</li>
								))}
							</ul>
						</Panel>
					)}

					<ul className="space-y-3 lg:col-span-2">
						{reviews.map((review) => (
							<li key={review.id} className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
								<div className="flex flex-wrap items-start justify-between gap-2">
									<div className="min-w-0">
										<p className="font-semibold text-slate-900">{review.customerName}</p>
										<p className="break-all font-mono text-[11px] text-slate-500">
											ID: {review.customerId}
										</p>
									</div>
									<div className="text-right">
										<Stars rating={review.rating} />
										<p className="mt-0.5 text-[11px] text-slate-500">
											{formatDate(review.createdAt)}
										</p>
									</div>
								</div>
								{review.comment ? (
									<p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
										{review.comment}
									</p>
								) : (
									<p className="mt-3 text-sm italic text-slate-400">Rating only, no written review.</p>
								)}
							</li>
						))}
					</ul>
				</div>
			)}
		</div>
	);
};
