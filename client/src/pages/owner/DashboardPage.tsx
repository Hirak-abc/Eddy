import type { LucideIcon } from "lucide-react";
import {
	AlertCircle,
	BadgeCheck,
	Check,
	ChevronRight,
	Facebook,
	Gift,
	Instagram,
	Link2,
	Plus,
	QrCode,
	Repeat,
	Send,
	Sparkles,
	Store,
	Ticket,
	Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import { CampaignChart } from "@/components/owner/dashboard/CampaignChart";
import { RecentActivity } from "@/components/owner/dashboard/RecentActivity";
import { StatCard } from "@/components/owner/dashboard/StatCard";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { useOwner } from "@/context/OwnerContext";
import { periodComparison, useOwnerDashboard } from "@/hooks/useOwnerDashboard";
import type { OwnerOutletContext } from "@/layouts/OwnerLayout";
import { ROUTES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { shopUrl } from "@/services/engagement.service";

const greetingFor = (date: Date) => {
	const h = date.getHours();
	if (h < 12) return "Good morning";
	if (h < 17) return "Good afternoon";
	return "Good evening";
};

const QUICK_ACTIONS: {
	to: string;
	label: string;
	hint: string;
	icon: LucideIcon;
}[] = [
	{
		to: ROUTES.OWNER_CREATE_FLYER,
		label: "New flyer",
		hint: "Generate with AI",
		icon: Sparkles,
	},
	{
		to: ROUTES.OWNER_COUPONS,
		label: "Coupons",
		hint: "Review requests",
		icon: Ticket,
	},
	{
		to: ROUTES.OWNER_QR,
		label: "QR standee",
		hint: "Print for counter",
		icon: QrCode,
	},
	{
		to: ROUTES.OWNER_REWARDS,
		label: "Spin rewards",
		hint: "Set prizes & odds",
		icon: Gift,
	},
];

const ChannelRow = ({
	icon: Icon,
	iconClass,
	name,
	account,
	connected,
}: {
	icon: LucideIcon;
	iconClass: string;
	name: string;
	account?: string;
	connected: boolean;
}) => (
	<li className="flex items-center gap-3 py-2.5">
		<span
			className={cn(
				"flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-white",
				iconClass,
			)}
		>
			<Icon size={16} />
		</span>
		<span className="min-w-0 flex-1">
			<span className="block truncate text-[13px] font-medium text-ink">
				{connected ? account || name : name}
			</span>
			<span className="block text-xs text-slate-500">
				{connected ? name : "Not connected"}
			</span>
		</span>
		<span
			className={cn(
				"inline-flex items-center gap-1.5 text-xs font-medium",
				connected ? "text-emerald-700" : "text-slate-400",
			)}
		>
			<span
				className={cn(
					"h-1.5 w-1.5 rounded-full",
					connected ? "bg-emerald-500" : "bg-slate-300",
				)}
			/>
			{connected ? "Live" : "Off"}
		</span>
	</li>
);

export const DashboardPage = () => {
	const navigate = useNavigate();
	const { socialAccounts } = useOwner();
	const outlet = useOutletContext<OwnerOutletContext | undefined>();
	const savedBusiness = outlet?.savedBusiness ?? null;
	const profileLoading = outlet?.profileLoading ?? false;

	const {
		isLoading,
		scansToday,
		followers,
		repeatRate,
		couponTransactions,
		couponRequests,
		redemptions,
		flyers,
	} = useOwnerDashboard();
	const [linkCopied, setLinkCopied] = useState(false);

	const copyShopLink = async () => {
		if (!savedBusiness?._id) return;
		try {
			await navigator.clipboard.writeText(shopUrl(savedBusiness._id));
			setLinkCopied(true);
			window.setTimeout(() => setLinkCopied(false), 2000);
		} catch {
			setLinkCopied(false);
		}
	};

	const now = new Date();
	const dateLabel = new Intl.DateTimeFormat("en-IN", {
		weekday: "long",
		day: "numeric",
		month: "long",
	}).format(now);

	const couponTimestamps = useMemo(
		() => (couponTransactions.data ?? []).map((t) => t.createdAt),
		[couponTransactions.data],
	);
	const coinTimestamps = useMemo(
		() =>
			(redemptions.data ?? [])
				.filter((r) => r.status === "APPROVED")
				.map((r) => r.reviewedAt || r.requestedAt),
		[redemptions.data],
	);
	const flyerTimestamps = useMemo(
		() => (flyers.data ?? []).map((f) => f.createdAt),
		[flyers.data],
	);

	const couponTrend = periodComparison(couponTimestamps, 7);
	const flyerList = flyers.data ?? [];
	const publishedCount = flyerList.filter(
		(f) => f.status === "PUBLISHED",
	).length;
	const scheduledCount = flyerList.filter(
		(f) => f.status === "SCHEDULED",
	).length;
	const readyCount = flyerList.filter((f) => f.status === "READY").length;

	const pendingCoupons = couponRequests.data?.length ?? 0;
	const pendingCoins = (redemptions.data ?? []).filter(
		(r) => r.status === "REQUESTED",
	).length;

	const chartError =
		couponTransactions.error && redemptions.error && flyers.error
			? "Couldn’t load campaign data. Try refreshing."
			: null;

	return (
		<div className="space-y-5 sm:space-y-6">
			{/* ── Welcome ─────────────────────────────────────────── */}
			<section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
				<div className="min-w-0">
					<p className="text-xs text-slate-500">
						{greetingFor(now)} · {dateLabel}
					</p>
					{profileLoading && !savedBusiness ? (
						<span className="mt-2 block h-7 w-48 animate-pulse rounded bg-slate-200/70" />
					) : (
						<h1 className="mt-1 flex items-center gap-2 text-xl font-semibold tracking-tight text-ink sm:text-2xl">
							<span className="truncate">
								{savedBusiness?.name ?? "Your shop"}
							</span>
							{savedBusiness?.verificationStatus === "VERIFIED" && (
								<BadgeCheck
									size={20}
									className="shrink-0 text-brand-600"
									aria-label="Verified business"
								/>
							)}
						</h1>
					)}
					{savedBusiness?.category && (
						<p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500">
							<Store size={13} className="text-slate-400" />
							{savedBusiness.category}
						</p>
					)}
				</div>
				<div className="flex shrink-0 flex-wrap gap-2">
					{savedBusiness?._id && (
						<Button
							variant="outline"
							size="sm"
							className="h-9 bg-white"
							onClick={copyShopLink}
						>
							{linkCopied ? <Check size={15} /> : <Link2 size={15} />}
							{linkCopied ? "Link copied" : "Shop link"}
						</Button>
					)}
					<Button
						variant="outline"
						size="sm"
						className="h-9 bg-white"
						onClick={() => navigate(ROUTES.OWNER_QR)}
					>
						<QrCode size={15} />
						QR standee
					</Button>
					<Button
						size="sm"
						className="h-9"
						onClick={() => navigate(ROUTES.OWNER_CREATE_FLYER)}
					>
						<Plus size={15} />
						Create flyer
					</Button>
				</div>
			</section>

			{/* ── Needs attention ─────────────────────────────────── */}
			{(pendingCoupons > 0 || pendingCoins > 0) && (
				<div className="flex flex-col gap-2 rounded-[calc(var(--radius)+4px)] border border-amber-200 bg-amber-50/60 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
					<p className="flex items-center gap-2 text-amber-900">
						<AlertCircle size={16} className="shrink-0 text-amber-600" />
						<span>
							{[
								pendingCoupons > 0 &&
									`${pendingCoupons} coupon request${pendingCoupons > 1 ? "s" : ""}`,
								pendingCoins > 0 &&
									`${pendingCoins} coin redemption${pendingCoins > 1 ? "s" : ""}`,
							]
								.filter(Boolean)
								.join(" and ")}{" "}
							waiting for your review
						</span>
					</p>
					<div className="flex gap-4 pl-6 text-xs font-medium sm:pl-0">
						{pendingCoupons > 0 && (
							<Link
								to={ROUTES.OWNER_COUPONS}
								className="text-amber-800 hover:text-amber-950"
							>
								Review coupons →
							</Link>
						)}
						{pendingCoins > 0 && (
							<Link
								to={ROUTES.OWNER_WALLET}
								className="text-amber-800 hover:text-amber-950"
							>
								Review redemptions →
							</Link>
						)}
					</div>
				</div>
			)}

			{/* ── KPIs ────────────────────────────────────────────── */}
			<div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-5">
				<StatCard
					label="Followers"
					icon={Users}
					value={
						followers.data === null
							? null
							: followers.data.toLocaleString("en-IN")
					}
					description="Customers following your shop"
					error={followers.error}
					loading={isLoading}
				/>
				<StatCard
					label="QR scans today"
					icon={QrCode}
					value={
						scansToday.data === null
							? null
							: scansToday.data.toLocaleString("en-IN")
					}
					description="Recorded at your counter"
					error={scansToday.error}
					loading={isLoading}
				/>
				<StatCard
					label="Coupon redemptions · 7d"
					icon={Ticket}
					value={couponTransactions.data ? couponTrend.current : null}
					trend={{ ...couponTrend, label: "vs prev. 7d" }}
					description="Approved at your counter"
					error={couponTransactions.error}
					loading={isLoading}
				/>
				<StatCard
					label="Repeat customers"
					icon={Repeat}
					value={repeatRate.data ? `${repeatRate.data.rate}%` : null}
					description={
						repeatRate.data
							? `${repeatRate.data.repeatCustomers} of ${repeatRate.data.uniqueCustomers} returned · 30d`
							: "Returning scanners · 30d"
					}
					error={repeatRate.error}
					loading={isLoading}
				/>
				<StatCard
					label="Flyers published"
					icon={Send}
					value={flyers.data ? publishedCount : null}
					description={`${scheduledCount} scheduled · ${readyCount} ready to review`}
					error={flyers.error}
					loading={isLoading}
				/>
			</div>

			{/* ── Performance + activity ──────────────────────────── */}
			<div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
				<CampaignChart
					className="lg:col-span-2"
					couponRedemptions={couponTimestamps}
					coinRedemptions={coinTimestamps}
					flyersCreated={flyerTimestamps}
					loading={isLoading}
					error={chartError}
				/>
				<RecentActivity
					couponTransactions={couponTransactions.data ?? []}
					couponRequests={couponRequests.data ?? []}
					redemptions={redemptions.data ?? []}
					flyers={flyerList}
					loading={isLoading}
				/>
			</div>

			{/* ── Shortcuts + channels ────────────────────────────── */}
			<div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
				<Panel
					className="lg:col-span-2"
					title="Quick actions"
					bodyClassName="p-2 sm:p-2"
				>
					<ul className="grid grid-cols-2 sm:grid-cols-4">
						{QUICK_ACTIONS.map(({ to, label, hint, icon: Icon }) => (
							<li key={to}>
								<Link
									to={to}
									className="group flex items-center gap-3 rounded-md p-3 transition-colors hover:bg-slate-50"
								>
									<span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition-colors group-hover:border-brand-200 group-hover:text-brand-600">
										<Icon size={16} />
									</span>
									<span className="min-w-0">
										<span className="block truncate text-[13px] font-medium text-ink">
											{label}
										</span>
										<span className="block truncate text-xs text-slate-500">
											{hint}
										</span>
									</span>
								</Link>
							</li>
						))}
					</ul>
				</Panel>

				<Panel
					title="Connected channels"
					bodyClassName="py-1 sm:py-1"
					action={
						<Link
							to={ROUTES.OWNER_SOCIAL}
							className="inline-flex items-center text-xs font-medium text-brand-600 hover:text-brand-700"
						>
							Manage <ChevronRight size={14} />
						</Link>
					}
				>
					<ul className="divide-y divide-slate-100">
						<ChannelRow
							icon={Instagram}
							iconClass="bg-gradient-to-tr from-amber-500 via-rose-500 to-fuchsia-600"
							name="Instagram"
							account={socialAccounts.instagram.username}
							connected={socialAccounts.instagram.connected}
						/>
						<ChannelRow
							icon={Facebook}
							iconClass="bg-[#1877F2]"
							name="Facebook"
							account={socialAccounts.facebook.pageName}
							connected={socialAccounts.facebook.connected}
						/>
					</ul>
				</Panel>
			</div>
		</div>
	);
};
