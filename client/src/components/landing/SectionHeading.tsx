import { cn } from "@/lib/utils";

/** Shared heading block for marketing-site sections. */
export const SectionHeading = ({
	eyebrow,
	title,
	description,
	className,
}: {
	eyebrow: string;
	title: string;
	description?: string;
	className?: string;
}) => (
	<div className={cn("mx-auto max-w-2xl text-center", className)}>
		<p className="text-sm font-semibold text-brand-600">{eyebrow}</p>
		<h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
			{title}
		</h2>
		{description && (
			<p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
				{description}
			</p>
		)}
	</div>
);
