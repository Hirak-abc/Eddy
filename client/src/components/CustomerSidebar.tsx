import {
	History,
	Home,
	QrCode,
	ScanLine,
	Search,
	Settings,
	Star,
	Target,
	Ticket,
	UserCheck,
	Wallet,
	Zap,
} from "lucide-react";
import { Link } from "react-router-dom";
import { MAX_DAILY_SCANS } from "@/lib/constants";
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
		badge: "Soon",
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
		badge: "Soon",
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

const ScanCard = () => (
	<div className="rounded-2xl bg-gradient-to-br from-brand-600 to-brand-700 p-4 text-white">
		<div className="flex items-center gap-2 text-sm font-semibold">
			<ScanLine size={16} /> {MAX_DAILY_SCANS} scans a day
		</div>
		<p className="mt-1 text-xs leading-relaxed text-brand-100">
			Scan shop QR codes to earn coins and unlock spins.
		</p>
		<Link
			to="/customer/scan"
			className="mt-3 block rounded-xl bg-white py-2 text-center text-xs font-semibold text-brand-700 transition-colors hover:bg-brand-50"
		>
			Scan now
		</Link>
	</div>
);

/** Desktop sidebar for the Customer app. */
export const CustomerSidebar = () => (
	<AppSidebar
		homePath="/customer/home"
		sections={sections}
		footer={<ScanCard />}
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
