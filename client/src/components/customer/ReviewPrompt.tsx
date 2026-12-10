import { CheckCircle2, LoaderCircle, MessageSquareHeart, Star } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { REVIEW_COMMENT_MAX_LENGTH, reviewService } from "@/services/review.service";

const RATING_LABELS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

type Step = "checking" | "ask" | "form" | "skipped" | "done";

/**
 * Optional review after a spin: "Want to leave a review?" → stars + text.
 * Tied to the scan, so the server knows which shop it is for.
 */
export const ReviewPrompt = ({ scanId }: { scanId: string }) => {
	const [step, setStep] = useState<Step>("checking");
	const [rating, setRating] = useState(0);
	const [hovered, setHovered] = useState(0);
	const [comment, setComment] = useState("");
	const [submitting, setSubmitting] = useState(false);
	const [shopName, setShopName] = useState<string | null>(null);

	useEffect(() => {
		let active = true;
		void reviewService.getForScan(scanId).then((response) => {
			if (!active) return;
			setStep(response.success && response.data?.review ? "done" : "ask");
		});
		return () => {
			active = false;
		};
	}, [scanId]);

	const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (rating < 1) {
			toast.error("Tap a star to rate your visit.");
			return;
		}
		setSubmitting(true);
		const trimmed = comment.trim();
		const response = await reviewService.create({
			scanId,
			rating,
			...(trimmed ? { comment: trimmed } : {}),
		});
		setSubmitting(false);
		if (!response.success || !response.data) {
			if (response.error?.code === "REVIEW_ALREADY_SUBMITTED") {
				setStep("done");
				return;
			}
			toast.error(response.error?.message ?? "Could not send your review.");
			return;
		}
		setShopName(response.data.review.businessName);
		setStep("done");
		toast.success("Thanks for your review!");
	};

	if (step === "checking") return null;

	if (step === "done") {
		return (
			<div className="flex items-center gap-3 rounded-2xl border border-brand-100 bg-brand-50 p-4 text-sm text-brand-800">
				<CheckCircle2 size={20} className="shrink-0 text-brand-600" />
				<p>
					Thanks for reviewing {shopName ?? "this shop"}. The owner can read it in
					their reviews.
				</p>
			</div>
		);
	}

	if (step === "skipped") {
		return (
			<p className="text-center text-sm text-slate-500">
				Changed your mind?{" "}
				<button
					type="button"
					onClick={() => setStep("form")}
					className="font-semibold text-brand-700 hover:underline"
				>
					Leave a review
				</button>
			</p>
		);
	}

	if (step === "ask") {
		return (
			<div className="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm">
				<span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
					<MessageSquareHeart size={22} />
				</span>
				<h3 className="mt-3 text-base font-bold text-slate-900">Want to leave a review?</h3>
				<p className="mt-1 text-sm text-slate-500">
					Tell the shop how your visit went. It takes a few seconds.
				</p>
				<div className="mt-4 grid grid-cols-2 gap-2">
					<Button type="button" onClick={() => setStep("form")}>
						Yes, review
					</Button>
					<Button type="button" variant="outline" onClick={() => setStep("skipped")}>
						No thanks
					</Button>
				</div>
			</div>
		);
	}

	const shown = hovered || rating;

	return (
		<form
			onSubmit={(event) => void handleSubmit(event)}
			className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
		>
			<div className="text-center">
				<h3 className="text-base font-bold text-slate-900">Rate your visit</h3>
				<div
					role="radiogroup"
					aria-label="Star rating"
					className="mt-3 flex justify-center gap-1.5"
					onMouseLeave={() => setHovered(0)}
				>
					{[1, 2, 3, 4, 5].map((value) => (
						<button
							key={value}
							type="button"
							role="radio"
							aria-checked={rating === value}
							aria-label={`${value} star${value > 1 ? "s" : ""}`}
							onClick={() => setRating(value)}
							onMouseEnter={() => setHovered(value)}
							className="rounded-md p-1 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300"
						>
							<Star
								size={34}
								className={cn(
									"transition-colors",
									value <= shown ? "fill-amber-400 text-amber-400" : "text-slate-300",
								)}
							/>
						</button>
					))}
				</div>
				<p className="mt-1 h-5 text-sm font-medium text-slate-600">
					{RATING_LABELS[shown]}
				</p>
			</div>

			<div className="space-y-1.5">
				<label htmlFor={`review-${scanId}`} className="text-sm font-medium text-slate-700">
					Your review <span className="font-normal text-slate-400">(optional)</span>
				</label>
				<textarea
					id={`review-${scanId}`}
					value={comment}
					onChange={(event) => setComment(event.target.value)}
					maxLength={REVIEW_COMMENT_MAX_LENGTH}
					rows={4}
					placeholder="What did you like? What could be better?"
					className="w-full resize-none rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
				/>
				<p className="text-right text-xs tabular-nums text-slate-400">
					{comment.length}/{REVIEW_COMMENT_MAX_LENGTH}
				</p>
			</div>

			<div className="grid grid-cols-2 gap-2">
				<Button
					type="button"
					variant="outline"
					disabled={submitting}
					onClick={() => setStep("skipped")}
				>
					Cancel
				</Button>
				<Button type="submit" disabled={submitting || rating < 1}>
					{submitting && <LoaderCircle size={16} className="animate-spin" />}
					Submit review
				</Button>
			</div>
		</form>
	);
};
