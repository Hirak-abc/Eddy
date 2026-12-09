import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Bordered section card with an optional header row (title · description · action). */
export const Panel = ({
	title,
	description,
	action,
	children,
	className,
	bodyClassName,
}: {
	title?: ReactNode;
	description?: ReactNode;
	action?: ReactNode;
	children: ReactNode;
	className?: string;
	bodyClassName?: string;
}) => (
	<section
		className={cn(
			"flex min-w-0 flex-col rounded-[calc(var(--radius)+4px)] border border-slate-200 bg-white",
			className,
		)}
	>
		{(title || action) && (
			<header className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-5">
				<div className="min-w-0">
					{title && <h2 className="text-sm font-semibold text-ink">{title}</h2>}
					{description && (
						<p className="mt-0.5 text-xs text-slate-500">{description}</p>
					)}
				</div>
				{action && <div className="shrink-0">{action}</div>}
			</header>
		)}
		<div className={cn("flex-1 p-4 sm:p-5", bodyClassName)}>{children}</div>
	</section>
);
