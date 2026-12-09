import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Menu, Store, User, X } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { BrandMark } from "@/components/navigation/BrandMark";
import { ROUTES } from "@/lib/constants";

const SECTION_LINKS = [
	{ href: "#how-it-works", label: "How it works" },
	{ href: "#features", label: "Features" },
	{ href: "#gallery", label: "Flyers" },
	{ href: "#pricing", label: "Pricing" },
	{ href: "#faq", label: "FAQ" },
];

const SIGN_IN_OPTIONS = [
	{
		to: `${ROUTES.SIGN_IN}?role=OWNER`,
		label: "Business owner",
		hint: "Manage your shop",
		icon: Store,
	},
	{
		to: `${ROUTES.SIGN_IN}?role=CUSTOMER`,
		label: "Customer",
		hint: "Earn coins & rewards",
		icon: User,
	},
];

export const Navbar = () => {
	const [menuOpen, setMenuOpen] = useState(false);
	const [signInOpen, setSignInOpen] = useState(false);

	return (
		<nav className="fixed left-0 right-0 top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
			<div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
				<Link
					to={ROUTES.HOME}
					aria-label="Eddy home"
					className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
				>
					<BrandMark />
				</Link>

				<div className="hidden items-center gap-8 text-sm font-medium text-slate-600 lg:flex">
					{SECTION_LINKS.map((link) => (
						<a
							key={link.href}
							href={link.href}
							className="transition-colors hover:text-brand-600"
						>
							{link.label}
						</a>
					))}
				</div>

				<div className="hidden items-center gap-2 lg:flex">
					<div className="relative">
						{signInOpen && (
							<button
								type="button"
								tabIndex={-1}
								aria-label="Close sign-in menu"
								className="fixed inset-0 z-10 cursor-default"
								onClick={() => setSignInOpen(false)}
							/>
						)}
						<button
							type="button"
							className="relative z-20 flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
							onClick={() => setSignInOpen(!signInOpen)}
							aria-haspopup="menu"
							aria-expanded={signInOpen}
						>
							Sign in
							<ChevronDown
								className={`h-4 w-4 transition-transform ${signInOpen ? "rotate-180" : ""}`}
							/>
						</button>
						<AnimatePresence>
							{signInOpen && (
								<motion.div
									role="menu"
									initial={{ opacity: 0, y: -6 }}
									animate={{ opacity: 1, y: 0 }}
									exit={{ opacity: 0, y: -6 }}
									transition={{ duration: 0.15 }}
									className="absolute right-0 z-30 mt-2 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl"
								>
									{SIGN_IN_OPTIONS.map(({ to, label, hint, icon: Icon }) => (
										<Link
											key={to}
											to={to}
											role="menuitem"
											onClick={() => setSignInOpen(false)}
											className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-slate-50"
										>
											<span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
												<Icon size={18} />
											</span>
											<span>
												<span className="block text-sm font-semibold text-slate-900">
													{label}
												</span>
												<span className="block text-xs text-slate-500">
													{hint}
												</span>
											</span>
										</Link>
									))}
								</motion.div>
							)}
						</AnimatePresence>
					</div>
					<Link
						to={ROUTES.SIGN_UP}
						className="flex h-10 items-center rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white shadow-sm shadow-brand-600/20 transition-colors hover:bg-brand-700"
					>
						Get started
					</Link>
				</div>

				<button
					type="button"
					className="rounded-lg p-2 text-slate-700 transition-colors hover:bg-slate-100 lg:hidden"
					onClick={() => setMenuOpen(!menuOpen)}
					aria-label={menuOpen ? "Close menu" : "Open menu"}
					aria-expanded={menuOpen}
					aria-controls="mobile-menu"
				>
					{menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
				</button>
			</div>

			{menuOpen && (
				<div
					id="mobile-menu"
					className="space-y-1 border-t border-slate-200 bg-white px-4 pb-5 pt-3 lg:hidden"
				>
					{SECTION_LINKS.map((link) => (
						<a
							key={link.href}
							href={link.href}
							onClick={() => setMenuOpen(false)}
							className="block rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
						>
							{link.label}
						</a>
					))}
					<div className="grid grid-cols-2 gap-2 pt-3">
						{SIGN_IN_OPTIONS.map(({ to, label, icon: Icon }) => (
							<Link
								key={to}
								to={to}
								onClick={() => setMenuOpen(false)}
								className="flex flex-col items-center gap-1.5 rounded-2xl border border-slate-200 p-3 text-center text-xs font-semibold text-slate-700"
							>
								<span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
									<Icon size={20} />
								</span>
								Sign in as {label.toLowerCase()}
							</Link>
						))}
					</div>
					<Link
						to={ROUTES.SIGN_UP}
						onClick={() => setMenuOpen(false)}
						className="mt-2 flex h-11 items-center justify-center rounded-xl bg-brand-600 text-sm font-semibold text-white"
					>
						Get started
					</Link>
				</div>
			)}
		</nav>
	);
};
