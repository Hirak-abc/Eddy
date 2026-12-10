import {
	History,
	Home,
	QrCode,
	Search,
	Settings,
	Star,
	Target,
	Ticket,
	UserCheck,
	Wallet,
	Zap,
} from "lucide-react";
import { AppSidebar } from "./navigation/AppSidebar";
import { MobileTabBar } from "./navigation/MobileTabBar";
import type { NavItem, NavSection } from "./navigation/types";

const items = {
	home: { name: "Home", path: "/customer/home", icon: Home },
	discover: {
		name: "Discover",
		path: "/customer/discover",
		icon: Search,
		badge: "Soon",
	},
	scan: {
		name: "Scan QR",
		shortName: "Scan",
		path: "/customer/scan",
		icon: QrCode,
	},
	spin: {
		name: "Spin Wheel",
		shortName: "Spin",
		path: "/customer/spin-wheel",
		icon: Target,
	},
	wallet: { name: "Wallet", path: "/customer/wallet", icon: Wallet },
	history: { name: "History", path: "/customer/history", icon: History },
	coupons: { name: "Coupons", path: "/customer/coupons", icon: Ticket },
	following: {
		name: "Following",
		path: "/customer/following",
		icon: UserCheck,
	},
	streak: {
		name: "Streak",
		path: "/customer/streak",
		icon: Zap,
	},
	reviews: {
		name: "Reviews",
		path: "/customer/review-rating",
		icon: Star,
	},
	settings: { name: "Settings", path: "/customer/settings", icon: Settings },
} satisfies Record<string, NavItem>;

const sections: NavSection[] = [
	{
		title: "Explore",
		items: [items.home, items.discover, items.scan, items.following],
	},
	{
		title: "Rewards",
		items: [items.spin, items.coupons, items.streak, items.reviews],
	},
	{ title: "Money", items: [items.wallet, items.history] },
	{ title: "Account", items: [items.settings] },
];

const tabs: NavItem[] = [items.home, items.wallet, items.scan, items.coupons];

/** Desktop sidebar for the Customer app. */
export const CustomerSidebar = () => (
	<AppSidebar
		homePath="/customer/home"
		sections={sections}
	/>
);

/** Mobile bottom navigation for the Customer app. */
export const CustomerMobileNav = () => (
	<MobileTabBar
		tabs={tabs}
		primaryIndex={2}
		sections={sections}
		sheetTitle="Everything in Eddy"
	/>
);
