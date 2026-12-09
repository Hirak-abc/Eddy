import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { BellRing, Check } from "lucide-react";
import { Link } from "react-router-dom";

interface ComingSoonProps {
	eyebrow: string;
	title: string;
	highlight: string;
	description: string;
	icon: LucideIcon;
	/** @deprecated Kept for API compatibility; the light design uses the theme's brand colour. */
	accentFrom?: string;
	/** @deprecated Kept for API compatibility. */
	accentTo?: string;
	/** @deprecated Kept for API compatibility. */
	glowColor?: string;
	features?: string[];
	/** @deprecated The back button was removed; kept for API compatibility. */
	backTo?: string;
	/** @deprecated The back button was removed; kept for API compatibility. */
	backLabel?: string;
	secondaryTo?: string;
	secondaryLabel?: string;
}

/** Placeholder screen for features that are not live yet. Light, calm, on-brand. */
export const ComingSoon = ({
	eyebrow,
	title,
	highlight,
	description,
	icon: Icon,
	features = [],
	secondaryTo = "/owner/flyers",
	secondaryLabel = "Explore Flyer Studio",
}: ComingSoonProps) => (
	<motion.div
		initial={{ opacity: 0, y: 12 }}
		animate={{ opacity: 1, y: 0 }}
		transition={{ duration: 0.35, ease: "easeOut" }}
		className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white px-6 py-14 text-center shadow-card sm:px-12 sm:py-20"
	>
		<div
			aria-hidden="true"
			className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-brand-50 to-transparent"
		/>

		<div className="relative mx-auto max-w-xl">
			<span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 ring-1 ring-brand-100">
				<BellRing size={12} />
				{eyebrow}
			</span>

			<div className="mx-auto mt-7 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-lg shadow-brand-600/25">
				<Icon size={28} />
			</div>

			<h1 className="mt-6 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
				{title} <span className="text-brand-600">{highlight}</span>
			</h1>
			<p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-500 sm:text-base">
				{description}
			</p>

			{features.length > 0 && (
				<ul className="mx-auto mt-8 grid max-w-md gap-2 text-left sm:grid-cols-2">
					{features.map((feature) => (
						<li
							key={feature}
							className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-700 ring-1 ring-slate-200/70"
						>
							<Check size={14} className="shrink-0 text-brand-600" />
							{feature}
						</li>
					))}
				</ul>
			)}

			<div className="mt-10 flex justify-center">
				<Link
					to={secondaryTo}
					className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white shadow-sm shadow-brand-600/20 transition-colors hover:bg-brand-700"
				>
					{secondaryLabel}
				</Link>
			</div>
		</div>
	</motion.div>
);
