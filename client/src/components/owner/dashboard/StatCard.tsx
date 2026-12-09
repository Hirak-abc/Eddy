import type { LucideIcon } from "lucide-react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

export interface StatTrend {
	current: number;
	previous: number;
	/** e.g. "vs prev. 7 days" */
	label: string;
}

const TrendBadge = ({ trend }: { trend: StatTrend }) => {
	const { current, previous, label } = trend;
	if (current === 0 && previous === 0) return null;

	let text: string;
	let tone: "up" | "down" | "flat";
	if (previous === 0) {
		text = `+${current}`;
		tone = "up";
	} else {
		const pct = Math.round(((current - previous) / previous) * 100);
		text = `${pct > 0 ? "+" : ""}${pct}%`;
		tone = pct > 0 ? "up" : pct < 0 ? "down" : "flat";
	}
	const Icon =
		tone === "up" ? ArrowUpRight : tone === "down" ? ArrowDownRight : Minus;

	return (
		<span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500">
			<span
				className={cn(
					"inline-flex items-center gap-0.5 rounded px-1 py-px font-medium tabular-nums",
					tone === "up" && "bg-emerald-50 text-emerald-700",
					tone === "down" && "bg-rose-50 text-rose-700",
					tone === "flat" && "bg-slate-100 text-slate-600",
				)}
			>
				<Icon size={12} />
				{text}
			</span>
			{label}
		</span>
	);
};

/** Compact KPI card: small label, prominent metric, one line of context. */
export const StatCard = ({
	label,
	value,
	icon: Icon,
	description,
	trend,
	error,
	loading,
}: {
	label: string;
	value: string | number | null;
	icon: LucideIcon;
	description?: string;
	trend?: StatTrend;
	error?: string | null;
	loading?: boolean;
}) => (
	<div className="flex min-w-0 flex-col rounded-[calc(var(--radius)+4px)] border border-slate-200 bg-white p-3.5 sm:p-4">
		<div className="flex items-start justify-between gap-2">
			<span className="line-clamp-2 text-xs font-medium leading-snug text-slate-500 sm:truncate">
				{label}
			</span>
			<Icon size={15} className="shrink-0 text-slate-400" />
		</div>
		<div className="mt-2 text-xl font-semibold sm:text-2xl tracking-tight text-ink tabular-nums">
			{loading ? (
				<span className="inline-block h-7 w-16 animate-pulse rounded bg-slate-100 align-middle" />
			) : (
				(value ?? "—")
			)}
		</div>
		<div className="mt-1.5 min-h-[18px]">
			{error ? (
				<p
					className="line-clamp-2 text-xs text-rose-600 sm:truncate"
					title={error}
				>
					{error}
				</p>
			) : trend && !loading ? (
				<TrendBadge trend={trend} />
			) : description ? (
				<p
					className="line-clamp-2 text-xs leading-snug text-slate-500 sm:truncate"
					title={description}
				>
					{description}
				</p>
			) : null}
		</div>
	</div>
);
