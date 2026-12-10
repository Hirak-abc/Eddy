import { UserButton } from "@clerk/clerk-react";
import { CheckCircle2, ExternalLink, Sparkles, Store } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { BrandMark } from "../components/navigation/BrandMark";
import { isNavItemActive } from "../components/navigation/types";
import { OwnerMobileNav, Sidebar, useOwnerNav } from "../components/Sidebar";
import { Button } from "../components/ui/Button";
import { OwnerProvider, useOwner } from "../context/OwnerContext";
import { useApplyColorMode } from "../hooks/useColorMode";
import { ROUTES } from "../lib/constants";
import { cn } from "../lib/utils";
import {
	BUSINESS_PROFILE_UPDATED_EVENT,
	businessService,
	type OwnerBusiness,
} from "../services/business.service";

/** Data the owner shell shares with its pages via `useOutletContext`. */
export interface OwnerOutletContext {
	savedBusiness: OwnerBusiness | null;
	profileLoading: boolean;
}

const OwnerHeader = ({
	savedBusiness,
	profileLoading,
	profileError,
	onRetryProfile,
}: {
	savedBusiness: OwnerBusiness | null;
	profileLoading: boolean;
	profileError: string | null;
	onRetryProfile: () => void;
}) => {
	const { business, toggleAutoPublish } = useOwner();
	const { allItems } = useOwnerNav();
	const navigate = useNavigate();
	const location = useLocation();
	const isDashboard = location.pathname === ROUTES.OWNER_DASHBOARD;
	const pageTitle =
		allItems.find((item) => isNavItemActive(item, location.pathname))?.name ??
		"Dashboard";

	return (
		<header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md lg:h-14 lg:bg-white lg:px-6">
			{/* Left: page title (desktop) · brand + shop (mobile) · profile states */}
			<div className="flex min-w-0 items-center gap-3">
				<Link
					to={ROUTES.OWNER_DASHBOARD}
					className="lg:hidden"
					aria-label="Eddy dashboard"
				>
					<BrandMark size="sm" showWordmark={false} />
				</Link>

				<h1 className="hidden text-sm font-semibold text-ink lg:block">
					{pageTitle}
				</h1>

				{savedBusiness ? (
					<Link
						to={ROUTES.OWNER_PROFILE}
						className="group flex min-w-0 items-center gap-2.5 rounded-xl px-2 py-1.5 transition-colors hover:bg-slate-50 lg:hidden"
						title="View & edit business profile"
					>
						<div className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600 sm:flex">
							<Store size={16} />
						</div>
						<div className="flex min-w-0 flex-col text-left">
							<div className="flex items-center gap-1.5">
								<span className="truncate text-sm font-semibold text-ink group-hover:text-brand-700">
									{savedBusiness.name}
								</span>
								{savedBusiness.verificationStatus === "VERIFIED" && (
									<span title="Verified business" className="inline-flex">
										<CheckCircle2
											size={14}
											className="shrink-0 text-brand-600"
										/>
									</span>
								)}
							</div>
							<span className="truncate text-xs text-slate-500">
								{savedBusiness.category}
							</span>
						</div>
					</Link>
				) : profileLoading ? (
					<div className="flex items-center gap-2 text-xs font-medium text-slate-500">
						<span className="h-2 w-2 animate-pulse rounded-full bg-brand-500" />
						Loading shop profile…
					</div>
				) : profileError ? (
					<Button
						variant="outline"
						size="sm"
						onClick={onRetryProfile}
						title={profileError}
					>
						Retry profile
					</Button>
				) : !isDashboard ? (
					<Link
						to={ROUTES.OWNER_PROFILE}
						className="flex h-8 items-center gap-2 rounded-md bg-brand-50 px-2.5 text-xs font-medium text-brand-700 transition-colors hover:bg-brand-100"
						title="Set up your business profile"
					>
						<Store size={14} />
						Set your profile
					</Link>
				) : null}
			</div>

			{/* Right: actions */}
			<div className="flex shrink-0 items-center gap-2">
				<button
					type="button"
					onClick={async () => {
						const turningOn = !business.autoPublish;
						const saved = await toggleAutoPublish(turningOn);
						if (!saved) {
							toast.error("Could not change auto-publish. Try again.");
						} else if (turningOn) {
							toast.success(
								"Auto-publish on. New flyers will post 72 hours after they are generated.",
							);
						} else {
							toast.success(
								"Auto-publish paused. New flyers will wait for you to publish or schedule them. Flyers already scheduled keep their time.",
							);
						}
					}}
					aria-pressed={business.autoPublish}
					className={cn(
						"flex h-8 items-center gap-2 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium transition-colors hover:bg-slate-50",
						business.autoPublish ? "text-slate-700" : "text-slate-500",
					)}
					title={
						business.autoPublish
							? "New flyers post automatically 72 hours after generation. Click to pause."
							: "Paused: new flyers wait for you to publish or schedule. Click to turn on."
					}
				>
					<span
						className={cn(
							"h-1.5 w-1.5 rounded-full",
							business.autoPublish ? "bg-emerald-500" : "bg-slate-300",
						)}
					/>
					<span className="hidden sm:inline">Auto-publish</span>
					<span className="sm:hidden">Auto</span>{" "}
					<span className="text-slate-400">
						{business.autoPublish ? "On" : "Paused"}
					</span>
				</button>

				{business.id ? (
				<Link
						to={`/shop/${business.id}`}
						target="_blank"
						rel="noopener noreferrer"
						className="hidden h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-ink xl:flex"
						title="Preview customer shop page"
					>
						Live shop <ExternalLink size={12} />
					</Link>
				) : null}

				<Button
					onClick={() => navigate(ROUTES.OWNER_CREATE_FLYER)}
					size="sm"
					className="h-8 px-3"
				>
					<Sparkles size={14} />
					<span className="hidden sm:inline">Create flyer</span>
					<span className="sm:hidden">Create</span>
				</Button>

				<div className="flex items-center border-l border-slate-200 pl-2 sm:pl-3">
					<UserButton
						afterSignOutUrl={ROUTES.HOME}
						appearance={{
							elements: {
								avatarBox: "w-8 h-8 rounded-full",
							},
						}}
					/>
				</div>
			</div>
		</header>
	);
};

const OwnerWorkspace = () => {
	useApplyColorMode();
	const { syncSavedBusiness } = useOwner();
	const [savedBusiness, setSavedBusiness] = useState<OwnerBusiness | null>(
		null,
	);
	const [profileLoading, setProfileLoading] = useState(true);
	const [profileError, setProfileError] = useState<string | null>(null);
	const location = useLocation();

	const loadSavedBusiness = useCallback(async () => {
		setProfileLoading(true);
		const response = await businessService.getMine();
		if (!response.success) {
			setProfileError(
				response.error?.message ?? "Could not load your shop profile.",
			);
			setProfileLoading(false);
			return;
		}
		setSavedBusiness(response.data);
		// Every owner page reads the shop from context; keep it the saved one.
		syncSavedBusiness(response.data);
		setProfileError(null);
		setProfileLoading(false);
	}, [syncSavedBusiness]);

	useEffect(() => {
		void loadSavedBusiness();
		window.addEventListener(BUSINESS_PROFILE_UPDATED_EVENT, loadSavedBusiness);
		return () =>
			window.removeEventListener(
				BUSINESS_PROFILE_UPDATED_EVENT,
				loadSavedBusiness,
			);
	}, [loadSavedBusiness]);

	return (
		<div className="theme-owner flex min-h-screen bg-background">
			<Sidebar
				business={
					savedBusiness
						? {
								name: savedBusiness.name,
								category: savedBusiness.category,
								verified: savedBusiness.verificationStatus === "VERIFIED",
							}
						: null
				}
			/>

			<div className="flex min-w-0 flex-1 flex-col">
				<OwnerHeader
					savedBusiness={savedBusiness}
					profileLoading={profileLoading}
					profileError={profileError}
					onRetryProfile={() => void loadSavedBusiness()}
				/>

				{!profileLoading &&
					!profileError &&
					!savedBusiness &&
					location.pathname === ROUTES.OWNER_DASHBOARD && (
						<div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4 py-8 backdrop-blur-[2px]">
							<section
								role="dialog"
								aria-modal="true"
								aria-labelledby="owner-profile-prompt-title"
								className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-7 text-center shadow-xl sm:p-8"
							>
								<div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
									<Store size={24} />
								</div>
								<h1
									id="owner-profile-prompt-title"
									className="mt-5 text-xl font-semibold tracking-tight text-ink"
								>
									Set up your business profile
								</h1>
								<p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-500">
									Add your shop name, category and address to personalise your
									dashboard and get your shop ready for customers.
								</p>
								<Link
									to={ROUTES.OWNER_PROFILE}
									className="profile-color-blink mx-auto mt-6 flex h-10 w-full items-center justify-center gap-2 rounded-md border text-sm font-medium transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/30"
								>
									<Store size={16} />
									<span>Set your profile</span>
								</Link>
								<p className="mt-3 text-xs text-slate-400">
									Your shop name will appear here once your profile is saved.
								</p>
							</section>
						</div>
					)}

				<main className="mx-auto w-full max-w-[1280px] flex-1 p-4 pb-safe-tabbar sm:p-6 sm:pb-safe-tabbar lg:px-8 lg:py-6">
					<Outlet
						context={
							{ savedBusiness, profileLoading } satisfies OwnerOutletContext
						}
					/>
				</main>

				<footer className="hidden border-t border-slate-200 px-8 py-4 lg:block">
					<div className="mx-auto flex w-full max-w-[1280px] items-center justify-between gap-2 text-xs text-slate-400">
						<p>© 2026 Eddy · Marketing for local businesses</p>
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

			<OwnerMobileNav />
		</div>
	);
};

export const OwnerLayout = () => (
	<OwnerProvider>
		<OwnerWorkspace />
	</OwnerProvider>
);
