import { CalendarClock, LoaderCircle, RotateCcw, X } from "lucide-react";
import { useEffect, useId, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import {
	type Flyer,
	flyerService,
	SOCIAL_CAPTION_MAX_LENGTH,
	SOCIAL_MAX_HASHTAGS,
} from "@/services/flyer.service";

/** "chai, #Lucknow  #chai" → ["#chai", "#Lucknow"] (display helper; the server re-validates). */
const parseHashtags = (value: string) => {
	const tags = value
		.split(/[\s,]+/)
		.map((t) => t.trim())
		.filter(Boolean)
		.map((t) => (t.startsWith("#") ? t : `#${t}`));
	return [...new Set(tags)];
};

/**
 * Modal for the owner to rewrite the AI-generated caption and hashtags before
 * the flyer is posted. Keeps its own draft so the page's 5-second refresh does
 * not overwrite what the owner is typing.
 */
export const FlyerCaptionEditor = ({
	flyer,
	onClose,
	onSaved,
}: {
	flyer: Flyer;
	onClose: () => void;
	onSaved: (flyer: Flyer) => void;
}) => {
	const titleId = useId();
	const initialCaption = flyer.caption ?? "";
	const initialTags = flyer.hashtags.join(" ");
	const [caption, setCaption] = useState(initialCaption);
	const [tagsText, setTagsText] = useState(initialTags);
	const [saving, setSaving] = useState(false);

	const hashtags = useMemo(() => parseHashtags(tagsText), [tagsText]);
	const postLength = [caption.trim(), hashtags.join(" ")]
		.filter(Boolean)
		.join("\n\n").length;
	const tooLong = postLength > SOCIAL_CAPTION_MAX_LENGTH;
	const tooManyTags = hashtags.length > SOCIAL_MAX_HASHTAGS;
	const dirty = caption !== initialCaption || tagsText !== initialTags;
	const canSave =
		dirty && caption.trim().length > 0 && !tooLong && !tooManyTags && !saving;

	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (e.key === "Escape" && !saving) onClose();
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [onClose, saving]);

	const handleSave = async () => {
		setSaving(true);
		const response = await flyerService.updateCaption(flyer.id, {
			caption: caption.trim(),
			hashtags,
		});
		setSaving(false);
		if (!response.success || !response.data) {
			toast.error(response.error?.message || "Could not save the caption.");
			return;
		}
		toast.success(
			flyer.status === "SCHEDULED"
				? "Caption saved. The scheduled post will use it."
				: "Caption saved.",
		);
		onSaved(response.data.flyer);
	};

	return (
		<div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-6">
			<button
				type="button"
				aria-label="Close caption editor"
				className="absolute inset-0 cursor-default"
				onClick={() => !saving && onClose()}
			/>
			<section
				role="dialog"
				aria-modal="true"
				aria-labelledby={titleId}
				className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-xl"
			>
				<header className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
					<div className="min-w-0">
						<h2 id={titleId} className="text-base font-semibold text-ink">
							Edit caption
						</h2>
						<p className="mt-0.5 truncate text-xs text-slate-500">
							{flyer.title}
						</p>
					</div>
					<button
						type="button"
						onClick={onClose}
						disabled={saving}
						aria-label="Close caption editor"
						className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
					>
						<X size={18} />
					</button>
				</header>

				<div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-5 sm:flex-row">
					{flyer.imageUrl && (
						<img
							src={flyer.imageUrl}
							alt={flyer.title}
							className="mx-auto max-h-48 w-auto shrink-0 rounded-lg object-contain ring-1 ring-slate-200 sm:mx-0 sm:max-h-none sm:w-44 sm:self-start"
						/>
					)}
					<div className="min-w-0 flex-1 space-y-4">
						<div>
							<label
								htmlFor={`${titleId}-caption`}
								className="text-sm font-medium text-ink"
							>
								Caption
							</label>
							<textarea
								id={`${titleId}-caption`}
								value={caption}
								onChange={(e) => setCaption(e.target.value)}
								rows={7}
								className="mt-1.5 w-full resize-y rounded-lg border border-slate-200 px-3 py-2 text-sm leading-relaxed text-ink focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
								placeholder="Write the text that goes with your flyer…"
							/>
						</div>
						<div>
							<label
								htmlFor={`${titleId}-tags`}
								className="text-sm font-medium text-ink"
							>
								Hashtags
							</label>
							<input
								id={`${titleId}-tags`}
								value={tagsText}
								onChange={(e) => setTagsText(e.target.value)}
								className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-ink focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
								placeholder="#chai #lucknow"
							/>
							<p
								className={cn(
									"mt-1 text-xs",
									tooManyTags ? "text-rose-600" : "text-slate-500",
								)}
							>
								Separate with spaces. {hashtags.length}/{SOCIAL_MAX_HASHTAGS}{" "}
								hashtags.
							</p>
						</div>

						<div className="flex flex-wrap items-center justify-between gap-2 text-xs">
							<span
								className={cn(
									"tabular-nums",
									tooLong ? "font-medium text-rose-600" : "text-slate-500",
								)}
							>
								{postLength}/{SOCIAL_CAPTION_MAX_LENGTH} characters with
								hashtags
							</span>
							{dirty && (
								<button
									type="button"
									onClick={() => {
										setCaption(initialCaption);
										setTagsText(initialTags);
									}}
									className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-ink"
								>
									<RotateCcw size={12} /> Undo changes
								</button>
							)}
						</div>

						{flyer.status === "SCHEDULED" && flyer.scheduledAt && (
							<p className="flex items-start gap-2 rounded-lg bg-brand-50 p-3 text-xs text-brand-800">
								<CalendarClock size={14} className="mt-0.5 shrink-0" />
								Scheduled for{" "}
								{new Date(flyer.scheduledAt).toLocaleString("en-IN")}. Your
								edited caption will be posted.
							</p>
						)}
					</div>
				</div>

				<footer className="flex flex-col-reverse gap-2 border-t border-slate-200 px-5 py-4 sm:flex-row sm:justify-end">
					<Button
						type="button"
						variant="outline"
						onClick={onClose}
						disabled={saving}
					>
						Cancel
					</Button>
					<Button
						type="button"
						onClick={() => void handleSave()}
						disabled={!canSave}
					>
						{saving && (
							<LoaderCircle size={14} className="mr-1.5 animate-spin" />
						)}
						Save caption
					</Button>
				</footer>
			</section>
		</div>
	);
};
