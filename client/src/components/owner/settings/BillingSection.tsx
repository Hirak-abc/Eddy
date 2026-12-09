import { CreditCard, ExternalLink, FileText, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { cn } from "@/lib/utils";
import {
	type BillingOverview,
	formatMoney,
	type SubscriptionStatus,
	type SubscriptionInvoice,
	subscriptionService,
} from "@/services/subscription.service";

const STATUS_STYLE: Record<SubscriptionStatus, { label: string; className: string }> = {
	ACTIVE: { label: "Active", className: "bg-emerald-50 text-emerald-700" },
	PENDING: { label: "Pending", className: "bg-slate-100 text-slate-600" },
	PAST_DUE: { label: "Payment due", className: "bg-rose-50 text-rose-700" },
	CANCELLED: { label: "Cancelled", className: "bg-slate-100 text-slate-600" },
	EXPIRED: { label: "Expired", className: "bg-slate-100 text-slate-600" },
};

const INVOICE_STATUS: Record<SubscriptionInvoice["status"], string> = {
	PAID: "bg-emerald-50 text-emerald-700",
	FAILED: "bg-rose-50 text-rose-700",
	REFUNDED: "bg-slate-100 text-slate-600",
};

const formatDate = (iso: string) =>
	new Date(iso).toLocaleDateString("en-IN", {
		day: "numeric",
		month: "short",
		year: "numeric",
	});

const formatMonth = (iso: string) =>
	new Date(iso).toLocaleDateString("en-IN", { month: "short", year: "numeric" });

const Skeleton = ({ className }: { className?: string }) => (
	<div className={cn("animate-pulse rounded-md bg-slate-100", className)} />
);

/**
 * Plan + invoices, read from GET /api/subscription. Shows real data only:
 * nothing appears until a verified Razorpay payment creates a subscription.
 */
export const BillingSection = () => {
	const [data, setData] = useState<BillingOverview | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(true);

	const load = useCallback(async () => {
		setLoading(true);
		setError(null);
		const response = await subscriptionService.getBillingOverview();
		if (response.success && response.data) {
			setData(response.data);
		} else {
			setError(response.error?.message ?? "Could not load billing details.");
		}
		setLoading(false);
	}, []);

	useEffect(() => {
		void load();
	}, [load]);

	if (loading) {
		return (
			<Panel title="Subscription">
				<div className="space-y-3">
					<Skeleton className="h-5 w-24" />
					<Skeleton className="h-8 w-32" />
					<Skeleton className="h-4 w-40" />
				</div>
			</Panel>
		);
	}

	if (error) {
		return (
			<Panel title="Subscription">
				<p className="text-sm text-slate-600">{error}</p>
				<Button variant="outline" size="sm" className="mt-3" onClick={() => void load()}>
					<RefreshCw size={14} /> Try again
				</Button>
			</Panel>
		);
	}

	const subscription = data?.subscription ?? null;
	const invoices = data?.invoices ?? [];
	const status = subscription ? STATUS_STYLE[subscription.status] : null;

	return (
		<>
			<Panel title="Subscription">
				{subscription && status ? (
					<div>
						<div className="flex items-center justify-between gap-3">
							<p className="text-sm font-semibold text-ink">{subscription.planName}</p>
							<span
								className={cn(
									"rounded-full px-2.5 py-0.5 text-xs font-semibold",
									status.className,
								)}
							>
								{status.label}
							</span>
						</div>
						<p className="mt-2 text-3xl font-bold tracking-tight text-ink">
							{formatMoney(subscription.amountPaise, subscription.currency)}
							<span className="text-sm font-medium text-slate-500">
								{" "}
								/ {subscription.interval === "YEARLY" ? "year" : "month"}
							</span>
						</p>
						{subscription.currentPeriodEnd && (
							<p className="mt-1 text-xs text-slate-500">
								{subscription.status === "ACTIVE" ? "Renews on" : "Ends on"}{" "}
								{formatDate(subscription.currentPeriodEnd)}
							</p>
						)}
					</div>
				) : (
					<div className="flex items-start gap-3">
						<span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
							<CreditCard size={18} />
						</span>
						<div>
							<p className="text-sm font-semibold text-ink">No active subscription</p>
							<p className="mt-0.5 text-xs leading-relaxed text-slate-500">
								Your plan, renewal date and payment status will show here once you
								subscribe.
							</p>
						</div>
					</div>
				)}
			</Panel>

			<Panel title="Invoices" bodyClassName={invoices.length ? "p-2 sm:p-2" : undefined}>
				{invoices.length === 0 ? (
					<p className="text-sm text-slate-500">No invoices yet.</p>
				) : (
					<ul className="divide-y divide-slate-100">
						{invoices.map((invoice) => {
							const content = (
								<>
									<FileText size={16} className="shrink-0 text-slate-400" />
									<span className="min-w-0 flex-1">
										<span className="block text-sm font-medium text-ink">
											{formatMonth(invoice.periodStart)}
										</span>
										<span className="block text-[11px] text-slate-500">
											{formatDate(invoice.periodStart)} – {formatDate(invoice.periodEnd)}
										</span>
									</span>
									<span className="text-sm font-semibold tabular-nums text-slate-700">
										{formatMoney(invoice.amountPaise, invoice.currency)}
									</span>
									<span
										className={cn(
											"rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase",
											INVOICE_STATUS[invoice.status],
										)}
									>
										{invoice.status.toLowerCase()}
									</span>
									{invoice.invoiceUrl && (
										<ExternalLink size={14} className="shrink-0 text-slate-400" />
									)}
								</>
							);
							const rowClass = "flex w-full items-center gap-3 rounded-lg px-3 py-2.5";
							return (
								<li key={invoice.id}>
									{invoice.invoiceUrl ? (
										<a
											href={invoice.invoiceUrl}
											target="_blank"
											rel="noopener noreferrer"
											className={cn(rowClass, "transition-colors hover:bg-slate-50")}
										>
											{content}
										</a>
									) : (
										<div className={rowClass}>{content}</div>
									)}
								</li>
							);
						})}
					</ul>
				)}
			</Panel>
		</>
	);
};
