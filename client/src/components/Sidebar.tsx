import {
	BadgeCheck,
	BarChart3,
	Gift,
	LayoutDashboard,
	MessageSquare,
	QrCode,
	Settings,
	Share2,
	Sparkles,
	Store,
	Ticket,
	TrendingUp,
	Wallet,
} from "lucide-react";
import { useOwner } from "@/context/OwnerContext";
import { ROUTES } from "@/lib/constants";
import { AppSidebar } from "./navigation/AppSidebar";
import { MobileTabBar } from "./navigation/MobileTabBar";
import type { NavItem, NavSection } from "./navigation/types";

const isFlyerStudio = (pathname: string) =>
	pathname.startsWith(ROUTES.OWNER_FLYERS) &&
	!pathname.startsWith(ROUTES.OWNER_TRENDS);

/** Owner navigation model — shared by the desktop sidebar and the mobile tab bar. */
export const useOwnerNav = () => {
	const { transactions, trendFlyer } = useOwner();
	const pendingCount = transactions.filter(
		(t) => t.status === "PENDING",
	).length;

	const items = {
		dashboard: {
			name: "Dashboard",
			shortName: "Home",
			path: ROUTES.OWNER_DASHBOARD,
			icon: LayoutDashboard,
		},
		analytics: {
			name: "Analytics",
			path: ROUTES.OWNER_ANALYTICS,
			icon: BarChart3,
			badge: "Soon",
		},
		flyers: {
			name: "Flyer Studio",
			shortName: "Flyers",
			path: ROUTES.OWNER_FLYERS,
			icon: Sparkles,
			match: isFlyerStudio,
			badge: trendFlyer ? "Auto 72h" : undefined,
			badgeTone: "blue",
		},
		coupons: {
			name: "Coupons & Deals",
			shortName: "Coupons",
			path: ROUTES.OWNER_COUPONS,
			icon: Ticket,
		},
		social: {
			name: "Social Media",
			shortName: "Social",
			path: ROUTES.OWNER_SOCIAL,
			icon: Share2,
		},
		trends: {
			name: "Local Trends",
			shortName: "Trends",
			path: ROUTES.OWNER_TRENDS,
			icon: TrendingUp,
			badge: "Soon",
		},
		qr: {
			name: "QR Standee",
			shortName: "QR Code",
			path: ROUTES.OWNER_QR,
			icon: QrCode,
		},
		rewards: {
			name: "Spin & Rewards",
			shortName: "Rewards",
			path: ROUTES.OWNER_REWARDS,
			icon: Gift,
		},
		reviews: {
			name: "Reviews",
			path: ROUTES.OWNER_REVIEWS,
			icon: MessageSquare,
			badge: "Soon",
		},
		wallet: {
			name: "Wallet & Ledger",
			shortName: "Wallet",
			path: ROUTES.OWNER_WALLET,
			icon: Wallet,
			badge: pendingCount > 0 ? `${pendingCount}` : undefined,
			badgeTone: "amber",
		},
		profile: {
			name: "Business Profile",
			shortName: "Profile",
			path: ROUTES.OWNER_PROFILE,
			icon: Store,
		},
		settings: {
			name: "Settings & Billing",
			shortName: "Settings",
			path: ROUTES.OWNER_SETTINGS,
			icon: Settings,
		},
	} satisfies Record<string, NavItem>;

	const sections: NavSection[] = [
		{ title: "Overview", items: [items.dashboard, items.analytics] },
		{
			title: "Marketing",
			items: [items.flyers, items.coupons, items.social, items.trends],
		},
		{ title: "Customers", items: [items.qr, items.rewards, items.reviews] },
		{ title: "Finance", items: [items.wallet] },
	];
	const bottomItems: NavItem[] = [items.profile, items.settings];

	const tabs: NavItem[] = [
		items.dashboard,
		items.flyers,
		items.qr,
		items.wallet,
	];

	const allItems: NavItem[] = [
		...sections.flatMap((s) => s.items),
		...bottomItems,
	];

	return { sections, bottomItems, tabs, allItems };
};

export interface SidebarBusiness {
	name: string;
	category?: string;
	verified?: boolean;
}

/** Desktop sidebar for the Business Owner workspace. */
export const Sidebar = ({
	business,
}: {
	business?: SidebarBusiness | null;
}) => {
	const { sections, bottomItems } = useOwnerNav();
	return (
		<AppSidebar
			homePath={ROUTES.OWNER_DASHBOARD}
			roleLabel="for Business"
			workspace={
				business
					? {
							name: business.name,
							meta: business.category,
							href: ROUTES.OWNER_PROFILE,
							badge: business.verified ? (
								<BadgeCheck
									size={14}
									className="shrink-0 text-brand-600"
									aria-label="Verified business"
								/>
							) : undefined,
						}
					: undefined
			}
			sections={sections}
			bottomItems={bottomItems}
		/>
	);
};

/** Mobile bottom navigation for the Business Owner workspace. */
export const OwnerMobileNav = () => {
	const { sections, bottomItems, tabs } = useOwnerNav();
	return (
		<MobileTabBar
			tabs={tabs}
			primaryIndex={2}
			sections={[...sections, { title: "Account", items: bottomItems }]}
			sheetTitle="Business tools"
		/>
	);
};
