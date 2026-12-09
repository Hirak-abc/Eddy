import { cn } from "@/lib/utils";

/** Eddy app-icon logo + optional wordmark. Shared by landing, owner and customer shells. */
export const BrandMark = ({
	size = "md",
	showWordmark = true,
	className,
	wordmarkClassName,
}: {
	size?: "sm" | "md";
	showWordmark?: boolean;
	className?: string;
	wordmarkClassName?: string;
}) => (
	<span className={cn("flex items-center gap-2.5", className)}>
		<img
			src="/logo-mark.png"
			alt={showWordmark ? "" : "Eddy"}
			width={36}
			height={36}
			className={cn(
				"shrink-0 select-none",
				size === "sm" ? "h-8 w-8" : "h-9 w-9",
			)}
			draggable={false}
		/>
		{showWordmark && (
			<span
				className={cn(
					"text-lg font-extrabold tracking-tight text-slate-900",
					wordmarkClassName,
				)}
			>
				Eddy
			</span>
		)}
	</span>
);
