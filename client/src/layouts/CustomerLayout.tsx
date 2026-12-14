import { Coins, MapPin, UserRound } from "lucide-react";
import { Link, Outlet } from "react-router-dom";
import {
	CustomerMobileNav,
	CustomerSidebar,
} from "../components/CustomerSidebar";
import { BrandMark } from "../components/navigation/BrandMark";
import { useApplyColorMode } from "../hooks/useColorMode";
import { useCustomerWallet } from "../hooks/useCustomerWallet";
import { useProfilePhoto } from "../hooks/useProfilePhoto";
import { useUsername } from "../hooks/useUsername";
import { ChooseUsernameScreen } from "../components/customer/ChooseUsernameScreen";
import { ROUTES } from "../lib/constants";

export const CustomerLayout = () => {
	useApplyColorMode();
	const { photoUrl } = useProfilePhoto();
	const { wallet, isLoading } = useCustomerWallet();
	const { username, setUsername } = useUsername();

	return (
		<div className="theme-customer flex min-h-screen bg-background">
			<CustomerSidebar />

			<div className="flex min-w-0 flex-1 flex-col">
				<header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md sm:px-6">
					<div className="flex items-center gap-3">
						<Link
							to={ROUTES.CUSTOMER_HOME}
							className="lg:hidden"
							aria-label="Eddy home"
						>
							<BrandMark size="sm" showWordmark={false} />
						</Link>
						<div className="flex items-center gap-1.5 text-sm font-medium text-slate-600">
							<MapPin size={15} className="text-brand-600" />
							Lucknow
						</div>
					</div>
					<div className="flex items-center gap-2.5">
						<Link
							to={ROUTES.CUSTOMER_WALLET}
							className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-sm font-semibold tabular-nums text-brand-700 ring-1 ring-brand-100 transition-colors hover:bg-brand-100"
							title="Coin balance"
						>
							<Coins size={15} className="text-brand-500" />
							{isLoading ? "…" : (wallet?.balance ?? "—")}
						</Link>
						<Link
							to={ROUTES.CUSTOMER_PROFILE}
							title="View profile"
							aria-label="View profile"
							className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-brand-600 text-sm font-bold text-white ring-2 ring-brand-100 transition hover:ring-brand-300 focus-visible:outline-none focus-visible:ring-brand-500"
						>
							{photoUrl ? (
								<img
									src={photoUrl}
									alt="Profile"
									className="h-full w-full object-cover"
								/>
							) : (
								username ? (
									username[0].toUpperCase()
								) : (
									<UserRound size={16} />
								)
							)}
						</Link>
					</div>
				</header>

				<main className="mx-auto w-full max-w-6xl flex-1 p-4 pb-safe-tabbar sm:p-6 sm:pb-safe-tabbar lg:pb-8">
					{/* Customers pick a username before anything else, so shops never see a raw id. */}
					{username === null ? (
						<ChooseUsernameScreen onSaved={setUsername} />
					) : (
						<Outlet />
					)}
				</main>

				<footer className="hidden border-t border-slate-200 bg-white px-6 py-4 lg:block">
					<div className="flex items-center justify-between gap-2 text-xs text-slate-400">
						<p>© 2026 Eddy. All rights reserved.</p>
						<div className="flex items-center gap-4">
							<Link
								to="/privacy"
								className="font-medium text-slate-500 hover:text-brand-600"
							>
								Privacy Policy
							</Link>
							<Link
								to="/terms"
								className="font-medium text-slate-500 hover:text-brand-600"
							>
								Terms of Service
							</Link>
						</div>
					</div>
				</footer>
			</div>

			<CustomerMobileNav />
		</div>
	);
};
