import { ArrowRight, Check, ChevronDown } from "lucide-react";
import { Link } from "react-router-dom";
import {
	MAX_DAILY_SCANS_PER_SHOP,
	MAX_WALLET_COINS,
	ROUTES,
	SUBSCRIPTION_PRICE_INR,
} from "@/lib/constants";
import { SectionHeading } from "./SectionHeading";

const PLAN_FEATURES = [
	"AI flyer drafts with captions and hashtags",
	"Instagram & Facebook publishing and scheduling",
	"Counter QR standee, spin wheel and coin rewards",
	"Flyer coupons and redemption tracking",
	"Owner dashboard with scans and redemptions",
];

const FAQS = [
	{
		q: "Do my customers need to download an app?",
		a: "No. Eddy works in the phone browser. Customers scan your counter QR with their camera, sign in once, and start earning coins.",
	},
	{
		q: "How do coins work?",
		a: `1 coin is worth ₹1. Customers can redeem once they have at least 50 coins, and a wallet holds up to ${MAX_WALLET_COINS} coins. Redemptions are approved by you at the counter.`,
	},
	{
		q: "Can customers misuse QR scans?",
		a: `Each customer can scan a shop's QR at most ${MAX_DAILY_SCANS_PER_SHOP} times a day, and every scan, coin and coupon is checked and recorded on Eddy's servers — not on the customer's phone.`,
	},
	{
		q: "What are streak bonuses?",
		a: "Customers who scan a shop QR every day build a streak: 5 days in a row earns +10 coins, 20 days +15 and 30 days +20. Missing a day resets it.",
	},
	{
		q: "Where can I publish my flyers?",
		a: "Instagram and Facebook. Connect your accounts once, then post right away or schedule for later.",
	},
	{
		q: "How long are flyer coupons valid?",
		a: "Each flyer coupon can be used once and is valid for 96 hours.",
	},
];

export const PricingFaqSection = () => (
	<section id="pricing" className="scroll-mt-20 bg-white py-20 sm:py-24">
		<div className="mx-auto grid max-w-7xl grid-cols-1 gap-14 px-4 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 lg:px-8">
			<div>
				<SectionHeading
					eyebrow="Pricing"
					title="One simple plan"
					description="Everything Eddy does, for one monthly price."
					className="lg:mx-0 lg:text-left"
				/>
				<div className="mt-10 rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-8">
					<p className="text-sm font-semibold text-brand-600">Eddy Starter</p>
					<p className="mt-3 flex items-baseline gap-1.5">
						<span className="text-5xl font-extrabold tracking-tight text-slate-900">
							₹{SUBSCRIPTION_PRICE_INR}
						</span>
						<span className="text-slate-500">/ month</span>
					</p>
					<ul className="mt-7 space-y-3">
						{PLAN_FEATURES.map((f) => (
							<li
								key={f}
								className="flex items-start gap-3 text-sm text-slate-700"
							>
								<Check
									size={17}
									className="mt-0.5 shrink-0 text-brand-600"
									strokeWidth={2.5}
								/>
								{f}
							</li>
						))}
					</ul>
					<div className="mt-8 flex flex-col gap-3 sm:flex-row">
						<Link
							to={ROUTES.SIGN_UP}
							className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
						>
							Get started <ArrowRight size={15} />
						</Link>
						<Link
							to={ROUTES.PRICING}
							className="inline-flex h-11 flex-1 items-center justify-center rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
						>
							Plan details
						</Link>
					</div>
				</div>
			</div>

			<div id="faq" className="scroll-mt-20">
				<SectionHeading
					eyebrow="FAQ"
					title="Questions shop owners ask"
					className="lg:mx-0 lg:text-left"
				/>
				<div className="mt-10 divide-y divide-slate-200 rounded-2xl border border-slate-200">
					{FAQS.map(({ q, a }) => (
						<details key={q} className="group px-5 py-4 sm:px-6">
							<summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-sm font-semibold text-slate-900 sm:text-base [&::-webkit-details-marker]:hidden">
								{q}
								<ChevronDown
									size={18}
									className="shrink-0 text-slate-400 transition-transform group-open:rotate-180"
								/>
							</summary>
							<p className="mt-3 text-sm leading-relaxed text-slate-600">{a}</p>
						</details>
					))}
				</div>
			</div>
		</div>
	</section>
);
