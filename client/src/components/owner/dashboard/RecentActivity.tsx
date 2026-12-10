import type { LucideIcon } from "lucide-react";
import {
	AlertTriangle,
	CheckCircle2,
	Clock,
	Coins,
	Send,
	Sparkles,
	Ticket,
	XCircle,
} from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Panel } from "@/components/ui/Panel";
import { ROUTES } from "@/lib/constants";
import { cn, formatCurrency, formatRelativeTime } from "@/lib/utils";
import {
	type CouponBalanceTransaction,
	type CouponUseRequest,
	describeTransactionOffer,
} from "@/services/coupon.service";
import type { Flyer } from "@/services/flyer.service";
import type { Redemption } from "@/services/redemption.service";

type Tone = "brand" | "success" | "warning" | "danger" | "neutral";

interface ActivityEvent {
	id: string;
	at: string;
	title: string;
	detail: string;
	href: string;
	icon: LucideIcon;
	tone: Tone;
}

const SKELETON_ROWS = ["s1", "s2", "s3", "s4"];

const toneClass: Record<Tone, string> = {
	brand: "bg-brand-50 text-brand-600",
	success: "bg-emerald-50 text-emerald-600",
	warning: "bg-amber-50 text-amber-600",
	danger: "bg-rose-50 text-rose-600",
	neutral: "bg-slate-100 text-slate-500",
};

const flyerEvent = (f: Flyer): ActivityEvent => {
	const base = {
		id: `flyer-${f.id}`,
		at: f.updatedAt || f.createdAt,
		detail: f.title || f.topic || "Untitled flyer",
		href: ROUTES.OWNER_FLYERS,
	};
	switch (f.status) {
		case "PUBLISHED":
			return { ...base, title: "Flyer published", icon: Send, tone: "success" };
		case "SCHEDULED":
			return { ...base, title: "Flyer scheduled", icon: Clock, tone: "brand" };
		case "READY":
			return {
				...base,
				title: "Flyer ready to review",
				icon: Sparkles,
				tone: "brand",
			};
		case "FAILED":
			return {
				...base,
				title: "Flyer generation failed",
				icon: AlertTriangle,
				tone: "danger",
			};
		default:
			return {
				...base,
				title: "Flyer generating",
				icon: Sparkles,
				tone: "neutral",
			};
	}
};

const redemptionEvent = (r: Redemption): ActivityEvent => {
	const base = {
		id: `redemption-${r._id}`,
		at: r.reviewedAt || r.requestedAt,
		detail: `${r.offerName} · ${r.coinsCost} coins`,
		href: ROUTES.OWNER_WALLET,
	};
	switch (r.status) {
		case "REQUESTED":
			return {
				...base,
				title: "Coin redemption requested",
				icon: Coins,
				tone: "warning",
			};
		case "APPROVED":
			return {
				...base,
				title: "Coin redemption approved",
				icon: CheckCircle2,
				tone: "success",
			};
		case "REJECTED":
			return {
				...base,
				title: "Coin redemption rejected",
				icon: XCircle,
				tone: "danger",
			};
		default:
			return {
				...base,
				title: `Coin redemption ${r.status.toLowerCase()}`,
				icon: Coins,
				tone: "neutral",
			};
	}
};

/** Latest events across flyers, coupons and coin redemptions (real records only). */
export const RecentActivity = ({
	couponTransactions,
	couponRequests,
	redemptions,
	flyers,
	loading,
	limit = 7,
	className,
}: {
	couponTransactions: CouponBalanceTransaction[];
	couponRequests: CouponUseRequest[];
	redemptions: Redemption[];
	flyers: Flyer[];
	loading?: boolean;
	limit?: number;
	className?: string;
}) => {
	const events = useMemo(() => {
		const all: ActivityEvent[] = [
			...couponTransactions.map((t) => ({
				id: `coupon-tx-${t.id}`,
				at: t.createdAt,
				title: "Coupon redeemed",
				detail:
					t.billAmount !== undefined
						? `${describeTransactionOffer(t)} · bill ${formatCurrency(t.billAmount)}`
						: describeTransactionOffer(t),
				href: ROUTES.OWNER_COUPONS,
				icon: Ticket,
				tone: "success" as const,
			})),
			...couponRequests
				.filter((r) => r.requestedAt)
				.map((r) => ({
					id: `coupon-req-${r.id}`,
					at: r.requestedAt as string,
					title: "Coupon use requested",
					detail: `${r.customerName || "A customer"} · ${r.title}`,
					href: ROUTES.OWNER_COUPONS,
					icon: Ticket,
					tone: "warning" as const,
				})),
			...redemptions.map(redemptionEvent),
			...flyers.map(flyerEvent),
		];
		return all
			.filter((e) => !Number.isNaN(new Date(e.at).getTime()))
			.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
			.slice(0, limit);
	}, [couponTransactions, couponRequests, redemptions, flyers, limit]);

	return (
		<Panel
			className={className}
			title="Recent activity"
			description="Flyers, coupons and coin redemptions"
			bodyClassName="p-0 sm:p-0"
		>
			{loading ? (
				<ul className="divide-y divide-slate-100">
					{SKELETON_ROWS.map((key) => (
						<li key={key} className="flex items-center gap-3 px-4 py-3 sm:px-5">
							<span className="h-8 w-8 animate-pulse rounded-md bg-slate-100" />
							<span className="h-3 flex-1 animate-pulse rounded bg-slate-100" />
						</li>
					))}
				</ul>
			) : events.length === 0 ? (
				<div className="flex h-full min-h-[200px] flex-col items-center justify-center px-6 py-10 text-center">
					<p className="text-sm font-medium text-ink">No activity yet</p>
					<p className="mt-1 max-w-[240px] text-xs text-slate-500">
						Create a flyer or add a coupon — customer activity will show up
						here.
					</p>
				</div>
			) : (
				<ul className="divide-y divide-slate-100">
					{events.map((e) => {
						const Icon = e.icon;
						return (
							<li key={e.id}>
								<Link
									to={e.href}
									className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-slate-50 sm:px-5"
								>
									<span
										className={cn(
											"flex h-8 w-8 shrink-0 items-center justify-center rounded-md",
											toneClass[e.tone],
										)}
									>
										<Icon size={15} />
									</span>
									<span className="min-w-0 flex-1">
										<span className="block truncate text-[13px] font-medium text-ink">
											{e.title}
										</span>
										<span className="block truncate text-xs text-slate-500">
											{e.detail}
										</span>
									</span>
									<time
										dateTime={e.at}
										className="shrink-0 text-xs text-slate-400 tabular-nums"
									>
										{formatRelativeTime(e.at)}
									</time>
								</Link>
							</li>
						);
					})}
				</ul>
			)}
		</Panel>
	);
};
