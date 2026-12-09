import { ArrowRight, Check, Store, User } from "lucide-react";
import { Link } from "react-router-dom";
import { ROUTES } from "@/lib/constants";
import { cn } from "@/lib/utils";

const AUDIENCES = [
	{
		theme: "theme-owner",
		icon: Store,
		eyebrow: "For shop owners",
		title: "Run your marketing in minutes a day",
		points: [
			"AI flyers with captions and hashtags",
			"Post or schedule to Instagram & Facebook",
			"Counter QR, spin wheel and coupons",
			"Dashboard of scans, redemptions and repeat customers",
		],
		cta: "Sign in as owner",
		to: `${ROUTES.SIGN_IN}?role=OWNER`,
	},
	{
		theme: "theme-customer",
		icon: User,
		eyebrow: "For customers",
		title: "Get rewarded for visiting shops you love",
		points: [
			"Scan the shop QR — no app download needed",
			"Earn coins (1 coin = ₹1) and spin for rewards",
			"Daily streak bonuses up to +20 coins",
			"Redeem coupons right at the counter",
		],
		cta: "Sign in as customer",
		to: `${ROUTES.SIGN_IN}?role=CUSTOMER`,
	},
];

export const AudienceSection = () => (
	<section className="bg-white py-20 sm:py-24">
		<div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
			{AUDIENCES.map(
				({ theme, icon: Icon, eyebrow, title, points, cta, to }) => (
					<div
						key={eyebrow}
						className={cn(
							theme,
							"flex flex-col rounded-3xl border border-brand-100 bg-brand-50/60 p-7 sm:p-9",
						)}
					>
						<span className="inline-flex w-fit items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-brand-700 ring-1 ring-brand-100">
							<Icon size={14} /> {eyebrow}
						</span>
						<h3 className="mt-5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
							{title}
						</h3>
						<ul className="mt-6 space-y-3">
							{points.map((p) => (
								<li
									key={p}
									className="flex items-start gap-3 text-sm text-slate-700 sm:text-base"
								>
									<span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white">
										<Check size={12} strokeWidth={3} />
									</span>
									{p}
								</li>
							))}
						</ul>
						<Link
							to={to}
							className="mt-8 inline-flex w-fit items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
						>
							{cta} <ArrowRight size={15} />
						</Link>
					</div>
				),
			)}
		</div>
	</section>
);
