import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { BrandMark } from "./BrandMark";
import {
	isNavItemActive,
	type NavItem,
	type NavSection,
	navBadgeClass,
} from "./types";

interface AppSidebarProps {
	homePath: string;
	/** Optional subtitle under the name, shown as "Eddy <roleLabel>". */
	roleLabel?: string;
	/** Workspace identity shown in the header (e.g. shop name + category). */
	workspace?: { name: string; meta?: string; href?: string; badge?: ReactNode };
	sections: NavSection[];
	/** Items pinned to the bottom (e.g. profile, settings). */
	bottomItems?: NavItem[];
	footer?: ReactNode;
}

const SidebarLink = ({
	item,
	pathname,
}: {
	item: NavItem;
	pathname: string;
}) => {
	const Icon = item.icon;
	const active = isNavItemActive(item, pathname);
	return (
		<Link
			to={item.path}
			aria-current={active ? "page" : undefined}
			className={cn(
				"group flex h-8 items-center gap-2.5 rounded-md px-2 text-[13px] transition-colors",
				active
					? "bg-brand-50 font-medium text-brand-700"
					: "text-slate-600 hover:bg-slate-100 hover:text-ink",
			)}
		>
			<Icon
				size={16}
				strokeWidth={2}
				className={cn(
					"shrink-0",
					active
						? "text-brand-600"
						: "text-slate-400 group-hover:text-slate-500",
				)}
			/>
			<span className="flex-1 truncate">{item.name}</span>
			{item.badge && (
				<span
					className={cn(
						"rounded px-1.5 py-px text-[10px] font-medium",
						navBadgeClass[item.badgeTone ?? "neutral"],
					)}
				>
					{item.badge}
				</span>
			)}
		</Link>
	);
};

/** Desktop-only (lg+) persistent sidebar. Mobile uses MobileTabBar instead. */
export const AppSidebar = ({
	homePath,
	roleLabel,
	workspace,
	sections,
	bottomItems = [],
	footer,
}: AppSidebarProps) => {
	const { pathname } = useLocation();

	return (
		<aside className="sticky top-0 hidden h-screen w-60 shrink-0 select-none flex-col border-r border-slate-200 bg-white lg:flex">
			<div className="flex h-14 shrink-0 items-center border-b border-slate-200 px-3">
				<Link
					to={workspace?.href ?? homePath}
					className="flex min-w-0 flex-1 items-center gap-2.5 rounded-md px-1.5 py-1 transition-colors hover:bg-slate-50"
				>
					<BrandMark size="sm" showWordmark={false} />
					<span className="min-w-0 flex-1">
						<span className="flex items-center gap-1.5">
							<span className="truncate text-[13px] font-semibold text-ink">
								{workspace?.name || "Eddy"}
							</span>
							{workspace?.badge}
						</span>
						{(workspace?.meta || roleLabel) && (
							<span className="block truncate text-xs text-slate-500">
								{workspace?.meta || `Eddy ${roleLabel}`}
							</span>
						)}
					</span>
				</Link>
			</div>

			<nav
				className="flex-1 space-y-5 overflow-y-auto px-3 py-4"
				aria-label="Main navigation"
			>
				{sections.map((section, idx) => (
					<div key={section.title ?? idx}>
						{section.title && (
							<p className="mb-1 px-2 text-[11px] font-medium text-slate-400">
								{section.title}
							</p>
						)}
						<ul className="space-y-px">
							{section.items.map((item) => (
								<li key={item.path}>
									<SidebarLink item={item} pathname={pathname} />
								</li>
							))}
						</ul>
					</div>
				))}
			</nav>

			{bottomItems.length > 0 && (
				<ul className="shrink-0 space-y-px border-t border-slate-200 px-3 py-3">
					{bottomItems.map((item) => (
						<li key={item.path}>
							<SidebarLink item={item} pathname={pathname} />
						</li>
					))}
				</ul>
			)}

			{footer && (
				<div className="shrink-0 border-t border-slate-200 p-3">{footer}</div>
			)}
		</aside>
	);
};
