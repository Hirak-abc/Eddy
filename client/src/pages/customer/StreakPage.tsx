import {
	CalendarCheck,
	Check,
	Coins,
	Flame,
	Lock,
	QrCode,
	RotateCcw,
	Wallet,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useCustomerStreak } from "@/hooks/useCustomerStreak";
import {
	ROUTES,
	STREAK_CYCLE_DAYS,
	STREAK_MILESTONES,
	STREAK_RESET_INACTIVE_DAYS,
} from "@/lib/constants";
import { cn } from "@/lib/utils";

const formatDay = (date: string | null) => {
	if (!date) return "No scans yet";
	const [y, m, d] = date.split("-").map(Number);
	return new Date(y, m - 1, d).toLocaleDateString("en-IN", {
		day: "numeric",
		month: "short",
		year: "numeric",
	});
};

export const StreakPage = () => {
	const { streak, isLoading, error, refresh } = useCustomerStreak();

	const milestones = streak?.milestones ?? STREAK_MILESTONES;
	const cycleLength = streak?.cycleLength ?? STREAK_CYCLE_DAYS;
	const resetDays =
		streak?.resetAfterInactiveDays ?? STREAK_RESET_INACTIVE_DAYS;
	const current = streak?.currentStreak ?? 0;
	// Server sends streak % cycle; show a completed cycle (e.g. day 30) as full, not 0.
	const rawCycleDay = streak?.cycleDay ?? 0;
	const cycleDay = current > 0 && rawCycleDay === 0 ? cycleLength : rawCycleDay;
	const next = streak?.nextMilestone;
	const progressPct = Math.min(100, (cycleDay / cycleLength) * 100);

	if (error && !streak) {
		return (
			<div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-center">
				<p className="text-sm font-medium text-rose-700">{error}</p>
				<button
					type="button"
					onClick={() => void refresh()}
					className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-rose-700 ring-1 ring-rose-200 hover:bg-rose-100"
				>
					<RotateCcw size={14} /> Try again
				</button>
			</div>
		);
	}

	return (
		<div className="mx-auto grid w-full max-w-3xl grid-cols-1 gap-4 sm:gap-5">
			{/* Hero */}
			<section className="overflow-hidden rounded-2xl bg-brand-700 p-5 text-white sm:p-6">
				<div className="flex items-start justify-between gap-4">
					<div className="min-w-0">
						<p className="text-xs font-semibold uppercase tracking-wider text-brand-200">
							Your scan streak
						</p>
						<div className="mt-2 flex items-baseline gap-2">
							{isLoading ? (
								<span className="inline-block h-10 w-16 animate-pulse rounded bg-white/20" />
							) : (
								<span className="text-5xl font-bold tabular-nums tracking-tight">
									{current}
								</span>
							)}
							<span className="text-base font-medium text-brand-100">
								{current === 1 ? "day" : "days"}
							</span>
						</div>
						<p className="mt-2 text-sm text-brand-100">
							{isLoading
								? "Loading your streak…"
								: streak?.scannedToday
									? "Today's scan is counted. Come back tomorrow to keep it going."
									: current > 0
										? "Scan a shop QR today to extend your streak."
										: "Scan any shop QR code to start your streak."}
						</p>
					</div>
					<span
						className={cn(
							"flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl",
							streak?.scannedToday
								? "bg-white text-brand-600"
								: "bg-white/15 text-white",
						)}
					>
						<Flame size={28} />
					</span>
				</div>

				{/* Cycle progress */}
				<div className="mt-6">
					<div className="flex items-center justify-between text-xs text-brand-100">
						<span>
							Day {cycleDay} of {cycleLength}
						</span>
						{next && !isLoading && (
							<span className="font-medium text-white">
								{next.daysLeft} {next.daysLeft === 1 ? "day" : "days"} to +
								{next.coins} coins
							</span>
						)}
					</div>
					<div className="relative mt-2 h-2.5 rounded-full bg-white/20">
						<div
							className="h-full rounded-full bg-white transition-all duration-500"
							style={{ width: `${progressPct}%` }}
						/>
						{milestones.map((m) => (
							<span
								key={m.day}
								className={cn(
									"absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2",
									cycleDay >= m.day
										? "border-white bg-brand-400"
										: "border-white/60 bg-brand-700",
								)}
								style={{ left: `${(m.day / cycleLength) * 100}%` }}
								title={`Day ${m.day}: +${m.coins} coins`}
							/>
						))}
					</div>
					<div className="relative mt-2 h-4 text-[11px] font-medium text-brand-100">
						{milestones.map((m) => (
							<span
								key={m.day}
								className="absolute -translate-x-1/2 whitespace-nowrap last:-translate-x-full"
								style={{ left: `${(m.day / cycleLength) * 100}%` }}
							>
								Day {m.day}
							</span>
						))}
					</div>
				</div>

				<Link
					to={ROUTES.CUSTOMER_SCAN}
					className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50 sm:w-auto"
				>
					<QrCode size={17} />
					{streak?.scannedToday ? "Scan another shop" : "Scan QR now"}
				</Link>
			</section>

			{/* Milestones */}
			<section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
				<h2 className="text-sm font-semibold text-ink">Streak bonuses</h2>
				<p className="mt-0.5 text-xs text-slate-500">
					Bonuses repeat every {cycleLength} days while your streak stays alive.
				</p>
				<ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
					{milestones.map((m) => {
						const reached = cycleDay >= m.day;
						const isNext = !reached && next?.day === m.day;
						return (
							<li
								key={m.day}
								className={cn(
									"flex items-center gap-3 rounded-xl border p-3 sm:flex-col sm:items-start",
									reached && "border-brand-200 bg-brand-50",
									isNext && "border-brand-300 bg-white ring-2 ring-brand-100",
									!reached && !isNext && "border-slate-200 bg-slate-50",
								)}
							>
								<span
									className={cn(
										"flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
										reached
											? "bg-brand-600 text-white"
											: isNext
												? "bg-brand-100 text-brand-700"
												: "bg-slate-200 text-slate-500",
									)}
								>
									{reached ? (
										<Check size={18} />
									) : isNext ? (
										<Flame size={18} />
									) : (
										<Lock size={16} />
									)}
								</span>
								<span className="min-w-0 flex-1">
									<span className="block text-sm font-semibold text-ink">
										{m.day} consecutive days
									</span>
									<span className="block text-xs text-slate-500">
										{reached
											? "Reached this cycle"
											: isNext
												? `${next?.daysLeft} ${next?.daysLeft === 1 ? "day" : "days"} to go`
												: "Locked"}
									</span>
								</span>
								<span
									className={cn(
										"shrink-0 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums",
										reached || isNext
											? "bg-brand-600 text-white"
											: "bg-slate-200 text-slate-600",
									)}
								>
									+{m.coins} coins
								</span>
							</li>
						);
					})}
				</ul>
			</section>

			{/* Stats */}
			<section className="grid grid-cols-2 gap-3">
				<div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4">
					<div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
						<Coins size={14} className="text-brand-600" /> Bonus coins earned
					</div>
					<p className="mt-1.5 text-2xl font-semibold tabular-nums text-ink">
						{isLoading ? "…" : (streak?.bonusCoinsEarned ?? 0)}
					</p>
				</div>
				<div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4">
					<div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
						<CalendarCheck size={14} className="text-brand-600" /> Last scan day
					</div>
					<p className="mt-1.5 truncate text-base font-semibold text-ink sm:text-lg">
						{isLoading ? "…" : formatDay(streak?.lastActiveDate ?? null)}
					</p>
				</div>
			</section>

			{/* Rules */}
			<section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
				<h2 className="text-sm font-semibold text-ink">How streaks work</h2>
				<ul className="mt-3 space-y-2.5 text-sm text-slate-600">
					<li className="flex gap-2.5">
						<QrCode size={16} className="mt-0.5 shrink-0 text-brand-600" />
						Scan any Eddy shop QR code to count the day. Several scans on the
						same day count once.
					</li>
					<li className="flex gap-2.5">
						<RotateCcw size={16} className="mt-0.5 shrink-0 text-brand-600" />
						Only unbroken daily streaks count: missing {resetDays === 1 ? 'even a single day' : `${resetDays} days in a row`} resets your streak to zero.
					</li>
					<li className="flex gap-2.5">
						<Wallet size={16} className="mt-0.5 shrink-0 text-brand-600" />
						Bonus coins go straight to your wallet, up to the 100-coin wallet
						limit.
					</li>
				</ul>
			</section>
		</div>
	);
};
