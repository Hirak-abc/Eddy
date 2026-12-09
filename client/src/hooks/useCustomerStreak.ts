import { useCallback, useEffect, useState } from "react";
import {
	rewardsService,
	type StreakResponse,
} from "@/services/rewards.service";

export const STREAK_UPDATED_EVENT = "eddy-streak-updated";

/** Tell mounted streak views to re-fetch (e.g. after a successful QR scan). */
export const notifyStreakUpdated = () => {
	window.dispatchEvent(new Event(STREAK_UPDATED_EVENT));
};

/** Server-computed streak for the signed-in customer. Display only — no rules here. */
export const useCustomerStreak = () => {
	const [streak, setStreak] = useState<StreakResponse | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	const refresh = useCallback(async () => {
		const response = await rewardsService.getStreak();
		if (response.success && response.data) {
			setStreak(response.data);
			setError(null);
		} else {
			setError(response.error?.message ?? "Could not load your streak.");
		}
		setIsLoading(false);
	}, []);

	useEffect(() => {
		const onUpdate = () => void refresh();
		void refresh();
		window.addEventListener(STREAK_UPDATED_EVENT, onUpdate);
		return () => window.removeEventListener(STREAK_UPDATED_EVENT, onUpdate);
	}, [refresh]);

	return { streak, isLoading, error, refresh };
};
