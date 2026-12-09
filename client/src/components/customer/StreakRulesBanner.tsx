import { ChevronRight, Flame } from "lucide-react";
import { Link } from "react-router-dom";
import { ROUTES, STREAK_MILESTONES } from "@/lib/constants";

interface Milestone {
	day: number;
	coins: number;
}

/**
 * Compact strip at the top of every customer page explaining the streak bonus.
 * Milestones come from the server when available; constants are display defaults.
 */
export const StreakRulesBanner = ({
	milestones = STREAK_MILESTONES,
	currentStreak,
}: {
	milestones?: readonly Milestone[];
	currentStreak?: number | null;
}) => (
	<Link
		to={ROUTES.CUSTOMER_STREAK}
		className="group mb-4 flex items-center gap-3 rounded-xl border border-brand-100 bg-brand-50 px-3.5 py-2.5 transition-colors hover:border-brand-200 hover:bg-brand-100/70 sm:mb-6 sm:px-4"
	>
		<span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-white">
			<Flame size={18} />
		</span>
		<span className="min-w-0 flex-1">
			<span className="block text-[13px] font-semibold text-brand-900 sm:text-sm">
				Scan daily, earn streak bonuses
				{typeof currentStreak === "number" && currentStreak > 0 && (
					<span className="ml-2 rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-brand-700 ring-1 ring-brand-200">
						{currentStreak}-day streak
					</span>
				)}
			</span>
			<span className="mt-0.5 block text-xs leading-snug text-brand-800/80 sm:text-[13px]">
				{milestones.map((m, i) => (
					<span key={m.day}>
						{i > 0 && <span className="mx-1.5 text-brand-300">•</span>}
						Scan{" "}
						<strong className="font-semibold text-brand-900">
							{m.day} consecutive days
						</strong>{" "}
						→{" "}
						<strong className="font-semibold text-brand-700">
							+{m.coins} coins
						</strong>
					</span>
				))}
			</span>
		</span>
		<ChevronRight
			size={18}
			className="hidden shrink-0 text-brand-500 transition-transform group-hover:translate-x-0.5 sm:block"
		/>
	</Link>
);
