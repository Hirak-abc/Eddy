import type { ElementType } from "react";

export type NavBadgeTone = "neutral" | "blue" | "amber";

export interface NavItem {
	name: string;
	/** Short label used under icons on mobile (tab bar and icon grid). */
	shortName?: string;
	path: string;
	icon: ElementType;
	badge?: string;
	badgeTone?: NavBadgeTone;
	/** Custom active matcher; defaults to exact or nested-path match. */
	match?: (pathname: string) => boolean;
}

export interface NavSection {
	title?: string;
	items: NavItem[];
}

export const isNavItemActive = (item: NavItem, pathname: string) =>
	item.match
		? item.match(pathname)
		: pathname === item.path || pathname.startsWith(`${item.path}/`);

export const navBadgeClass: Record<NavBadgeTone, string> = {
	neutral: "bg-slate-100 text-slate-500",
	blue: "bg-brand-50 text-brand-700",
	amber: "bg-amber-100 text-amber-700",
};
