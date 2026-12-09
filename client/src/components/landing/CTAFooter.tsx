import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { BrandMark } from "@/components/navigation/BrandMark";
import { ROUTES } from "@/lib/constants";

const FOOTER_COLUMNS = [
	{
		title: "Product",
		links: [
			{ to: ROUTES.FEATURES, label: "Features" },
			{ to: ROUTES.PRICING, label: "Pricing" },
		],
	},
	{
		title: "Company",
		links: [
			{ to: ROUTES.ABOUT, label: "About" },
			{ to: ROUTES.CONTACT, label: "Contact" },
			{ to: ROUTES.SUPPORT, label: "Support" },
		],
	},
	{
		title: "Resources",
		links: [
			{ to: ROUTES.DOCUMENTATION, label: "Documentation" },
			{ to: ROUTES.HELP_CENTER, label: "Help Center" },
		],
	},
	{
		title: "Legal",
		links: [
			{ to: ROUTES.PRIVACY, label: "Privacy" },
			{ to: ROUTES.TERMS, label: "Terms" },
			{ to: ROUTES.DATA_DELETION, label: "Data Deletion" },
			{ to: "/cookies", label: "Cookies" },
		],
	},
];

export const CTAFooter = () => (
	<>
		<section
			id="cta"
			className="mx-auto max-w-7xl bg-white px-4 pb-20 sm:px-6 sm:pb-24 lg:px-8"
		>
			<div className="relative overflow-hidden rounded-3xl bg-brand-600 px-6 py-14 text-center sm:px-12 sm:py-16">
				<div
					aria-hidden="true"
					className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-500/60"
				/>
				<div
					aria-hidden="true"
					className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full bg-brand-700/60"
				/>
				<div className="relative">
					<h2 className="mx-auto max-w-2xl text-3xl font-bold tracking-tight text-white sm:text-4xl">
						Ready to bring more customers back?
					</h2>
					<p className="mx-auto mt-4 max-w-xl text-base text-brand-100 sm:text-lg">
						Set up your shop, print your QR and post your first flyer today.
					</p>
					<div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
						<Link
							to={ROUTES.SIGN_UP}
							className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-white px-6 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50 sm:w-auto"
						>
							Get started <ArrowRight size={16} />
						</Link>
						<Link
							to={ROUTES.CONTACT}
							className="inline-flex h-12 w-full items-center justify-center rounded-xl px-6 text-sm font-semibold text-white ring-1 ring-white/40 transition-colors hover:bg-white/10 sm:w-auto"
						>
							Talk to us
						</Link>
					</div>
				</div>
			</div>
		</section>

		<footer className="border-t border-slate-200 bg-slate-50">
			<div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-4 py-14 sm:px-6 md:grid-cols-6 lg:px-8">
				<div className="col-span-2">
					<BrandMark />
					<p className="mt-3 max-w-xs text-sm text-slate-500">
						Marketing and customer rewards for local businesses.
					</p>
				</div>
				{FOOTER_COLUMNS.map((col) => (
					<div key={col.title}>
						<h4 className="text-sm font-semibold text-slate-900">
							{col.title}
						</h4>
						<ul className="mt-3 space-y-2">
							{col.links.map((l) => (
								<li key={l.label}>
									<Link
										to={l.to}
										className="text-sm text-slate-500 transition-colors hover:text-brand-600"
									>
										{l.label}
									</Link>
								</li>
							))}
						</ul>
					</div>
				))}
			</div>
			<div className="border-t border-slate-200 py-6 text-center text-xs text-slate-500">
				© 2026 Eddy. All rights reserved.
			</div>
		</footer>
	</>
);
