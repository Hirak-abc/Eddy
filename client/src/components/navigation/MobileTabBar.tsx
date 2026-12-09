import { AnimatePresence, motion } from "framer-motion";
import { LayoutGrid, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { isNavItemActive, type NavItem, type NavSection } from "./types";

interface MobileTabBarProps {
	/** Exactly 4 items; the item at `primaryIndex` is rendered as the raised centre button. */
	tabs: NavItem[];
	primaryIndex?: number;
	/** Everything, shown in the "More" sheet as an icon grid (Paytm / GPay style). */
	sections: NavSection[];
	sheetTitle?: string;
}

const label = (item: NavItem) => item.shortName ?? item.name;

/** Bottom tab bar + "More" icon-grid sheet. Visible below the lg breakpoint only. */
export const MobileTabBar = ({
	tabs,
	primaryIndex = 2,
	sections,
	sheetTitle = "All services",
}: MobileTabBarProps) => {
	const { pathname } = useLocation();
	// The sheet is tied to the path it was opened on, so navigating closes it.
	const [sheetPath, setSheetPath] = useState<string | null>(null);
	const sheetOpen = sheetPath === pathname;
	const setSheetOpen = (open: boolean) => setSheetPath(open ? pathname : null);

	useEffect(() => {
		if (!sheetOpen) return;
		const prev = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		const onKey = (e: KeyboardEvent) =>
			e.key === "Escape" && setSheetPath(null);
		window.addEventListener("keydown", onKey);
		return () => {
			document.body.style.overflow = prev;
			window.removeEventListener("keydown", onKey);
		};
	}, [sheetOpen]);

	const tabIsActive = tabs.some((t) => isNavItemActive(t, pathname));
	const slots: (NavItem | "more")[] = [...tabs, "more"];

	return (
		<>
			<nav
				aria-label="Primary"
				className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 shadow-nav backdrop-blur lg:hidden"
			>
				<ul className="mx-auto grid h-16 max-w-md grid-cols-5">
					{slots.map((slot, idx) => {
						if (slot === "more") {
							const active = sheetOpen || !tabIsActive;
							return (
								<li key="more">
									<button
										type="button"
										onClick={() => setSheetOpen(true)}
										aria-haspopup="dialog"
										aria-expanded={sheetOpen}
										className="flex h-full w-full flex-col items-center justify-center gap-1"
									>
										<span
											className={cn(
												"flex h-7 w-12 items-center justify-center rounded-full transition-colors",
												active
													? "bg-brand-50 text-brand-600"
													: "text-slate-500",
											)}
										>
											<LayoutGrid size={20} />
										</span>
										<span
											className={cn(
												"text-[11px] font-medium",
												active ? "text-brand-700" : "text-slate-500",
											)}
										>
											More
										</span>
									</button>
								</li>
							);
						}

						const Icon = slot.icon;
						const active = isNavItemActive(slot, pathname);

						if (idx === primaryIndex) {
							return (
								<li key={slot.path} className="flex justify-center">
									<Link
										to={slot.path}
										aria-current={active ? "page" : undefined}
										className="-mt-5 flex flex-col items-center gap-1"
									>
										<span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-600 text-white shadow-lg shadow-brand-600/30 ring-4 ring-white transition-transform active:scale-95">
											<Icon size={24} />
										</span>
										<span
											className={cn(
												"text-[11px] font-semibold",
												active ? "text-brand-700" : "text-slate-600",
											)}
										>
											{label(slot)}
										</span>
									</Link>
								</li>
							);
						}

						return (
							<li key={slot.path}>
								<Link
									to={slot.path}
									aria-current={active ? "page" : undefined}
									className="flex h-full flex-col items-center justify-center gap-1"
								>
									<span
										className={cn(
											"flex h-7 w-12 items-center justify-center rounded-full transition-colors",
											active ? "bg-brand-50 text-brand-600" : "text-slate-500",
										)}
									>
										<Icon size={20} />
									</span>
									<span
										className={cn(
											"text-[11px] font-medium",
											active ? "text-brand-700" : "text-slate-500",
										)}
									>
										{label(slot)}
									</span>
								</Link>
							</li>
						);
					})}
				</ul>
			</nav>

			<AnimatePresence>
				{sheetOpen && (
					<div
						className="fixed inset-0 z-50 lg:hidden"
						role="dialog"
						aria-modal="true"
						aria-label={sheetTitle}
					>
						<motion.div
							className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]"
							initial={{ opacity: 0 }}
							animate={{ opacity: 1 }}
							exit={{ opacity: 0 }}
							onClick={() => setSheetOpen(false)}
						/>
						<motion.div
							className="safe-bottom absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-white shadow-2xl"
							initial={{ y: "100%" }}
							animate={{ y: 0 }}
							exit={{ y: "100%" }}
							transition={{ type: "spring", damping: 30, stiffness: 320 }}
						>
							<div className="sticky top-0 z-10 bg-white/95 px-5 pb-2 pt-3 backdrop-blur">
								<div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200" />
								<div className="flex items-center justify-between">
									<h2 className="text-base font-bold text-slate-900">
										{sheetTitle}
									</h2>
									<button
										type="button"
										onClick={() => setSheetOpen(false)}
										aria-label="Close"
										className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600"
									>
										<X size={18} />
									</button>
								</div>
							</div>

							<div className="space-y-6 px-5 pb-8 pt-2">
								{sections.map((section, sIdx) => (
									<section key={section.title ?? sIdx}>
										{section.title && (
											<h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
												{section.title}
											</h3>
										)}
										<ul className="grid grid-cols-4 gap-x-2 gap-y-5">
											{section.items.map((item) => {
												const Icon = item.icon;
												const active = isNavItemActive(item, pathname);
												return (
													<li key={item.path}>
														<Link
															to={item.path}
															aria-current={active ? "page" : undefined}
															className="flex flex-col items-center gap-1.5 text-center"
														>
															<span
																className={cn(
																	"relative flex h-12 w-12 items-center justify-center rounded-2xl transition-colors",
																	active
																		? "bg-brand-600 text-white shadow-md shadow-brand-600/25"
																		: "bg-brand-50 text-brand-600",
																)}
															>
																<Icon size={22} />
																{item.badge && (
																	<span className="absolute -right-2 -top-1.5 rounded-full bg-white px-1.5 py-px text-[9px] font-bold text-slate-500 ring-1 ring-slate-200">
																		{item.badge}
																	</span>
																)}
															</span>
															<span
																className={cn(
																	"line-clamp-2 text-[11px] leading-tight",
																	active
																		? "font-semibold text-brand-700"
																		: "font-medium text-slate-700",
																)}
															>
																{label(item)}
															</span>
														</Link>
													</li>
												);
											})}
										</ul>
									</section>
								))}
							</div>
						</motion.div>
					</div>
				)}
			</AnimatePresence>
		</>
	);
};
