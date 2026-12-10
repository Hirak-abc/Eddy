import { useMemo, useState } from "react";
import {
	Bar,
	BarChart,
	CartesianGrid,
	ResponsiveContainer,
	Tooltip,
	type TooltipProps,
	XAxis,
	YAxis,
} from "recharts";
import { Panel } from "@/components/ui/Panel";
import { buildDailySeries } from "@/hooks/useOwnerDashboard";
import { cn } from "@/lib/utils";

const RANGES = [7, 14, 30] as const;
type Range = (typeof RANGES)[number];

const SERIES = [
	{
		key: "couponRedemptions",
		label: "Coupon redemptions",
		short: "Coupons",
		color: "#1F3A5F",
	},
	{
		key: "coinRedemptions",
		label: "Coin redemptions",
		short: "Coins",
		color: "#8FA6C2",
	},
	{
		key: "flyersCreated",
		label: "Flyers created",
		short: "Flyers",
		color: "#CBD5E1",
	},
] as const;

const ChartTooltip = ({
	active,
	payload,
	label,
}: TooltipProps<number, string>) => {
	if (!active || !payload?.length) return null;
	return (
		<div className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
			<p className="mb-1 font-medium text-ink">{label}</p>
			{payload.map((entry) => (
				<p
					key={entry.dataKey as string}
					className="flex items-center gap-2 text-slate-600"
				>
					<span
						className="h-2 w-2 rounded-sm"
						style={{ backgroundColor: entry.color }}
					/>
					{entry.name}
					<span className="ml-auto pl-3 font-medium text-ink tabular-nums">
						{entry.value}
					</span>
				</p>
			))}
		</div>
	);
};

/** Daily campaign outcomes built from real coupon, coin-redemption and flyer records. */
export const CampaignChart = ({
	couponRedemptions,
	coinRedemptions,
	flyersCreated,
	loading,
	error,
	className,
}: {
	couponRedemptions: string[];
	coinRedemptions: string[];
	flyersCreated: string[];
	loading?: boolean;
	error?: string | null;
	className?: string;
}) => {
	const [range, setRange] = useState<Range>(14);

	const data = useMemo(
		() =>
			buildDailySeries(range, {
				couponRedemptions,
				coinRedemptions,
				flyersCreated,
			}),
		[range, couponRedemptions, coinRedemptions, flyersCreated],
	);

	const totals = useMemo(
		() =>
			SERIES.map((s) => ({
				...s,
				total: data.reduce((sum, point) => sum + point[s.key], 0),
			})),
		[data],
	);
	const hasData = totals.some((t) => t.total > 0);

	return (
		<Panel
			className={className}
			title="Campaign performance"
			description={`Daily activity over the last ${range} days`}
			action={
				<div
					role="tablist"
					aria-label="Date range"
					className="flex rounded-md border border-slate-200 p-0.5"
				>
					{RANGES.map((r) => (
						<button
							key={r}
							type="button"
							role="tab"
							aria-selected={range === r}
							onClick={() => setRange(r)}
							className={cn(
								"h-6 rounded px-2 text-xs font-medium tabular-nums transition-colors",
								range === r
									? "bg-slate-100 text-ink"
									: "text-slate-500 hover:text-ink",
							)}
						>
							{r}d
						</button>
					))}
				</div>
			}
		>
			<dl className="grid grid-cols-3 gap-3 border-b border-slate-100 pb-4">
				{totals.map((t) => (
					<div key={t.key} className="min-w-0">
						<dt className="flex items-center gap-1.5 truncate text-xs text-slate-500">
							<span
								className="h-2 w-2 shrink-0 rounded-sm"
								style={{ backgroundColor: t.color }}
							/>
							<span className="truncate sm:hidden">{t.short}</span>
							<span className="hidden truncate sm:inline">{t.label}</span>
						</dt>
						<dd className="mt-1 text-lg font-semibold text-ink tabular-nums">
							{loading ? "—" : t.total}
						</dd>
					</div>
				))}
			</dl>

			<div className="relative mt-4 h-48 sm:h-56">
				{error ? (
					<p className="flex h-full items-center justify-center text-sm text-rose-600">
						{error}
					</p>
				) : loading ? (
					<div className="h-full animate-pulse rounded-md bg-slate-50" />
				) : (
					<>
						<ResponsiveContainer width="100%" height="100%">
							<BarChart data={data} barCategoryGap="28%">
								<CartesianGrid vertical={false} stroke="#F1F5F9" />
								<XAxis
									dataKey="label"
									tickLine={false}
									axisLine={false}
									tick={{ fontSize: 11, fill: "#94A3B8" }}
									interval="preserveStartEnd"
									minTickGap={16}
								/>
								<YAxis
									allowDecimals={false}
									tickLine={false}
									axisLine={false}
									width={28}
									tick={{ fontSize: 11, fill: "#94A3B8" }}
								/>
								<Tooltip
									cursor={{ fill: "#F8FAFC" }}
									content={<ChartTooltip />}
								/>
								{SERIES.map((s, i) => (
									<Bar
										key={s.key}
										dataKey={s.key}
										name={s.label}
										stackId="activity"
										fill={s.color}
										radius={i === SERIES.length - 1 ? [3, 3, 0, 0] : 0}
										maxBarSize={28}
									/>
								))}
							</BarChart>
						</ResponsiveContainer>
						{!hasData && (
							<div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
								<p className="text-sm font-medium text-ink">
									No campaign activity yet
								</p>
								<p className="mt-1 max-w-xs text-xs text-slate-500">
									Redemptions and new flyers from the last {range} days will
									appear here.
								</p>
							</div>
						)}
					</>
				)}
			</div>
		</Panel>
	);
};
