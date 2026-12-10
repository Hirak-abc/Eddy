import { Gift, PenLine, Ticket } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FlyerCouponChoice } from "@/services/flyer.service";

export type CouponOptionKey = "3" | "5" | "10" | "FREE_ITEM" | "CUSTOM";

export interface CouponDraft {
	enabled: boolean;
	option: CouponOptionKey;
	item: string;
	text: string;
}

export const DEFAULT_COUPON_DRAFT: CouponDraft = {
	enabled: true,
	option: "5",
	item: "",
	text: "",
};

const OPTIONS: { key: CouponOptionKey; label: string }[] = [
	{ key: "3", label: "3% off" },
	{ key: "5", label: "5% off" },
	{ key: "10", label: "10% off" },
	{ key: "FREE_ITEM", label: "Free item" },
	{ key: "CUSTOM", label: "Other" },
];

/** Turns the form draft into the API choice, or an error message. */
export const couponChoiceFromDraft = (
	draft: CouponDraft,
): { choice: FlyerCouponChoice } | { error: string } => {
	if (!draft.enabled) return { choice: { enabled: false } };
	if (draft.option === "FREE_ITEM") {
		const item = draft.item.trim();
		return {
			choice: {
				enabled: true,
				offer: { type: "FREE_ITEM", ...(item ? { item } : {}) },
			},
		};
	}
	if (draft.option === "CUSTOM") {
		const text = draft.text.trim();
		if (text.length < 2) return { error: "Type the offer customers will get." };
		return { choice: { enabled: true, offer: { type: "CUSTOM", text } } };
	}
	return {
		choice: {
			enabled: true,
			offer: { type: "PERCENT", percent: Number(draft.option) as 3 | 5 | 10 },
		},
	};
};

/** Coupon on/off and offer choice for a custom flyer. */
export const FlyerCouponPicker = ({
	value,
	onChange,
}: {
	value: CouponDraft;
	onChange: (draft: CouponDraft) => void;
}) => {
	const set = (patch: Partial<CouponDraft>) => onChange({ ...value, ...patch });

	return (
		<fieldset className="space-y-4 rounded-2xl border border-slate-200 p-4">
			<div className="flex items-start justify-between gap-4">
				<div className="flex min-w-0 items-start gap-3">
					<span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
						<Ticket size={17} />
					</span>
					<div className="min-w-0">
						<legend className="text-sm font-bold text-slate-800">
							Add a coupon code
						</legend>
						<p className="mt-0.5 text-xs leading-relaxed text-slate-500">
							A one-time code is printed on the flyer. The offer stays a surprise
							until the customer redeems it in Eddy. Valid for 96 hours.
						</p>
					</div>
				</div>
				<button
					type="button"
					role="switch"
					aria-checked={value.enabled}
					aria-label="Add a coupon code"
					onClick={() => set({ enabled: !value.enabled })}
					className={cn(
						"relative mt-1 h-6 w-11 shrink-0 rounded-full transition-colors",
						value.enabled ? "bg-brand-600" : "bg-slate-300",
					)}
				>
					<span
						className={cn(
							"absolute left-1 top-1 h-4 w-4 rounded-full bg-[#fff] shadow transition-transform",
							value.enabled ? "translate-x-5" : "translate-x-0",
						)}
					/>
				</button>
			</div>

			{value.enabled && (
				<div className="space-y-3">
					<p className="text-xs font-semibold text-slate-600">What do customers get?</p>
					<div
						role="radiogroup"
						aria-label="Coupon offer"
						className="grid grid-cols-2 gap-2 sm:grid-cols-5"
					>
						{OPTIONS.map((option) => {
							const selected = value.option === option.key;
							return (
								<button
									key={option.key}
									type="button"
									role="radio"
									aria-checked={selected}
									onClick={() => set({ option: option.key })}
									className={cn(
										"flex h-11 items-center justify-center gap-1.5 rounded-xl border text-sm font-semibold transition",
										selected
											? "border-brand-600 bg-brand-50 text-brand-700 ring-2 ring-brand-100"
											: "border-slate-200 text-slate-700 hover:bg-slate-50",
									)}
								>
									{option.key === "FREE_ITEM" && <Gift size={15} />}
									{option.key === "CUSTOM" && <PenLine size={15} />}
									{option.label}
								</button>
							);
						})}
					</div>

					{value.option === "FREE_ITEM" && (
						<input
							value={value.item}
							onChange={(event) => set({ item: event.target.value })}
							maxLength={60}
							placeholder="Which item? e.g. Masala chai (optional)"
							aria-label="Free item"
							className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
						/>
					)}
					{value.option === "CUSTOM" && (
						<input
							value={value.text}
							onChange={(event) => set({ text: event.target.value })}
							maxLength={80}
							placeholder="e.g. Buy 1 get 1 free on samosas"
							aria-label="Custom offer"
							className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
						/>
					)}
				</div>
			)}
		</fieldset>
	);
};
