import { useCallback, useEffect, useState } from "react";
import {
	type CouponBalanceTransaction,
	type CouponUseRequest,
	couponService,
} from "@/services/coupon.service";
import { engagementService } from "@/services/engagement.service";
import { type Flyer, flyerService } from "@/services/flyer.service";
import { qrService } from "@/services/qr.service";
import {
	type Redemption,
	redemptionService,
} from "@/services/redemption.service";

/**
 * Read-only data for the owner dashboard, loaded from existing owner endpoints.
 * Each source loads and fails independently so one outage never blanks the page.
 * No business rules live here — only fetching and presentation-level aggregation.
 */

export interface RepeatRate {
	rate: number;
	repeatCustomers: number;
	uniqueCustomers: number;
}

interface Source<T> {
	data: T | null;
	error: string | null;
}

const empty = <T>(): Source<T> => ({ data: null, error: null });

export interface OwnerDashboardData {
	isLoading: boolean;
	scansToday: Source<number>;
	followers: Source<number>;
	repeatRate: Source<RepeatRate>;
	couponTransactions: Source<CouponBalanceTransaction[]>;
	couponRequests: Source<CouponUseRequest[]>;
	redemptions: Source<Redemption[]>;
	flyers: Source<Flyer[]>;
	refresh: () => Promise<void>;
}

export const useOwnerDashboard = (): OwnerDashboardData => {
	const [isLoading, setIsLoading] = useState(true);
	const [scansToday, setScansToday] = useState<Source<number>>(empty);
	const [followers, setFollowers] = useState<Source<number>>(empty);
	const [repeatRate, setRepeatRate] = useState<Source<RepeatRate>>(empty);
	const [couponTransactions, setCouponTransactions] =
		useState<Source<CouponBalanceTransaction[]>>(empty);
	const [couponRequests, setCouponRequests] =
		useState<Source<CouponUseRequest[]>>(empty);
	const [redemptions, setRedemptions] = useState<Source<Redemption[]>>(empty);
	const [flyers, setFlyers] = useState<Source<Flyer[]>>(empty);

	const refreshScans = useCallback(async () => {
		const res = await qrService.getOwnerScansCountToday();
		setScansToday(
			res.success && res.data
				? { data: res.data.scansToday, error: null }
				: {
						data: null,
						error: res.error?.message || "Unable to load today’s scans.",
					},
		);
	}, []);

	const refreshFollowers = useCallback(async () => {
		const res = await engagementService.getMyFollowerCount();
		setFollowers(
			res.success && res.data
				? { data: res.data.followerCount, error: null }
				: {
						data: null,
						error: res.error?.message || "Unable to load followers.",
					},
		);
	}, []);

	const refreshRepeatRate = useCallback(async () => {
		const res = await qrService.getOwnerRepeatRate();
		setRepeatRate(
			res.success && res.data
				? {
						data: {
							rate: res.data.repeatCustomerRate,
							repeatCustomers: res.data.repeatCustomers,
							uniqueCustomers: res.data.uniqueCustomers,
						},
						error: null,
					}
				: {
						data: null,
						error: res.error?.message || "Unable to load repeat rate.",
					},
		);
	}, []);

	const refreshActivity = useCallback(async () => {
		const [balanceRes, requestsRes, redemptionsRes, flyersRes] =
			await Promise.all([
				couponService.balance(),
				couponService.listOwnerRequests(),
				redemptionService.listOwner(),
				flyerService.list(),
			]);
		setCouponTransactions(
			balanceRes.success && balanceRes.data
				? { data: balanceRes.data.transactions, error: null }
				: {
						data: null,
						error: balanceRes.error?.message || "Unable to load coupons.",
					},
		);
		setCouponRequests(
			requestsRes.success && requestsRes.data
				? { data: requestsRes.data.requests, error: null }
				: {
						data: null,
						error:
							requestsRes.error?.message || "Unable to load coupon requests.",
					},
		);
		setRedemptions(
			redemptionsRes.success && redemptionsRes.data
				? { data: redemptionsRes.data, error: null }
				: {
						data: null,
						error:
							redemptionsRes.error?.message || "Unable to load redemptions.",
					},
		);
		setFlyers(
			flyersRes.success && flyersRes.data
				? { data: flyersRes.data.flyers, error: null }
				: {
						data: null,
						error: flyersRes.error?.message || "Unable to load flyers.",
					},
		);
	}, []);

	const refresh = useCallback(async () => {
		await Promise.all([
			refreshScans(),
			refreshFollowers(),
			refreshRepeatRate(),
			refreshActivity(),
		]);
		setIsLoading(false);
	}, [refreshActivity, refreshFollowers, refreshRepeatRate, refreshScans]);

	useEffect(() => {
		void refresh();
		// Same polling cadence the dashboard used before the redesign.
		const scansInterval = window.setInterval(() => {
			void refreshScans();
			void refreshFollowers();
		}, 30_000);
		const repeatInterval = window.setInterval(
			() => void refreshRepeatRate(),
			60_000,
		);
		const onFocus = () => void refresh();
		window.addEventListener("focus", onFocus);
		return () => {
			window.clearInterval(scansInterval);
			window.clearInterval(repeatInterval);
			window.removeEventListener("focus", onFocus);
		};
	}, [refresh, refreshFollowers, refreshRepeatRate, refreshScans]);

	return {
		isLoading,
		scansToday,
		followers,
		repeatRate,
		couponTransactions,
		couponRequests,
		redemptions,
		flyers,
		refresh,
	};
};

/* ── Presentation helpers ──────────────────────────────────────────────── */

const DAY_MS = 86_400_000;

const startOfDay = (d: Date) =>
	new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** Count timestamps falling in [now - days, now) vs the equal period before it. */
export const periodComparison = (timestamps: string[], days: number) => {
	const today = startOfDay(new Date()) + DAY_MS;
	const currentStart = today - days * DAY_MS;
	const previousStart = currentStart - days * DAY_MS;
	let current = 0;
	let previous = 0;
	for (const ts of timestamps) {
		const t = new Date(ts).getTime();
		if (Number.isNaN(t)) continue;
		if (t >= currentStart && t < today) current += 1;
		else if (t >= previousStart && t < currentStart) previous += 1;
	}
	return { current, previous };
};

export interface DailyPoint {
	key: string;
	label: string;
	couponRedemptions: number;
	coinRedemptions: number;
	flyersCreated: number;
}

/** Bucket real event timestamps into one row per local day for the last `days` days. */
export const buildDailySeries = (
	days: number,
	sources: {
		couponRedemptions: string[];
		coinRedemptions: string[];
		flyersCreated: string[];
	},
): DailyPoint[] => {
	const todayStart = startOfDay(new Date());
	const points: DailyPoint[] = [];
	const index = new Map<number, DailyPoint>();
	const fmt = new Intl.DateTimeFormat("en-IN", {
		day: "numeric",
		month: "short",
	});
	for (let i = days - 1; i >= 0; i -= 1) {
		const dayStart = todayStart - i * DAY_MS;
		const point: DailyPoint = {
			key: String(dayStart),
			label: fmt.format(new Date(dayStart)),
			couponRedemptions: 0,
			coinRedemptions: 0,
			flyersCreated: 0,
		};
		points.push(point);
		index.set(dayStart, point);
	}
	const add = (
		timestamps: string[],
		field: keyof Omit<DailyPoint, "key" | "label">,
	) => {
		for (const ts of timestamps) {
			const d = new Date(ts);
			if (Number.isNaN(d.getTime())) continue;
			const point = index.get(startOfDay(d));
			if (point) point[field] += 1;
		}
	};
	add(sources.couponRedemptions, "couponRedemptions");
	add(sources.coinRedemptions, "coinRedemptions");
	add(sources.flyersCreated, "flyersCreated");
	return points;
};
