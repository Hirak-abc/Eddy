import {
	ArrowRight,
	Coins,
	Facebook,
	Flame,
	Instagram,
	QrCode,
	Store,
	TrendingUp,
} from "lucide-react";
import { Link } from "react-router-dom";
import { ROUTES } from "@/lib/constants";

const TRUST_POINTS = [
	{ icon: Store, label: "Made for local shops in India" },
	{ icon: Instagram, label: "Publishes to Instagram & Facebook" },
];

/** Customer-app phone mock-up (illustration, not live data). */
const PhoneMock = () => (
	<div className="theme-customer w-[210px] rounded-[2rem] border-[6px] border-slate-900 bg-slate-900 shadow-2xl shadow-slate-900/30 sm:w-[230px]">
		<div className="overflow-hidden rounded-[1.6rem] bg-[#f6f8f7]">
			<div className="flex items-center justify-between bg-white px-4 pb-2.5 pt-4">
				<img src="/logo-mark.png" alt="" className="h-6 w-6" />
				<span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700 ring-1 ring-brand-100">
					<Coins size={11} /> 64
				</span>
			</div>
			<div className="space-y-2.5 p-3">
				<div className="rounded-2xl bg-brand-700 p-3 text-white">
					<p className="text-[10px] font-medium text-brand-100">Wallet</p>
					<p className="mt-0.5 text-2xl font-bold tabular-nums">64 coins</p>
					<p className="text-[10px] text-brand-100">= ₹64 off at the counter</p>
				</div>
				<div className="flex items-center gap-2 rounded-2xl bg-white p-2.5 ring-1 ring-slate-200">
					<span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-600 text-white">
						<Flame size={14} />
					</span>
					<div className="min-w-0 flex-1">
						<p className="text-[11px] font-semibold text-slate-900">
							4-day streak
						</p>
						<div className="mt-1 h-1.5 rounded-full bg-brand-100">
							<div className="h-full w-4/5 rounded-full bg-brand-500" />
						</div>
					</div>
				</div>
				<div className="flex items-center justify-center gap-1.5 rounded-xl bg-brand-600 py-2 text-[11px] font-semibold text-white">
					<QrCode size={13} /> Scan shop QR
				</div>
			</div>
		</div>
	</div>
);

export const HeroSection = () => (
	<section className="relative overflow-hidden bg-gradient-to-b from-brand-50/70 via-white to-white pt-28 sm:pt-32">
		<div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-14 px-4 pb-16 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:px-8 lg:pb-24">
			<div className="text-center lg:text-left">
				<span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-brand-700 ring-1 ring-brand-100">
					<span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
					Flyers · Social posts · QR rewards
				</span>
				<h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
					Bring more customers{" "}
					<span className="text-brand-600">into your shop.</span>
				</h1>
				<p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg lg:mx-0">
					Eddy creates your flyers with AI, posts them to Instagram and
					Facebook, and rewards customers with coins when they visit and scan
					your counter QR — so they keep coming back.
				</p>
				<div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start">
					<Link
						to={ROUTES.SIGN_UP}
						className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 text-sm font-semibold text-white shadow-sm shadow-brand-600/25 transition-colors hover:bg-brand-700 sm:w-auto"
					>
						Get started <ArrowRight size={16} />
					</Link>
					<a
						href="#how-it-works"
						className="inline-flex h-12 w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-6 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 sm:w-auto"
					>
						See how it works
					</a>
				</div>
				<ul className="mt-10 flex flex-col items-center gap-3 text-sm text-slate-600 sm:flex-row sm:flex-wrap sm:justify-center sm:gap-x-6 lg:justify-start">
					{TRUST_POINTS.map(({ icon: Icon, label }) => (
						<li key={label} className="flex items-center gap-2">
							<Icon size={16} className="text-brand-600" />
							{label}
						</li>
					))}
				</ul>
			</div>

			{/* Product composition (illustration) */}
			<div
				className="relative mx-auto h-[440px] w-full max-w-[520px] sm:h-[520px]"
				aria-hidden="true"
			>
				<div className="absolute inset-x-6 bottom-6 top-10 rounded-[2.5rem] bg-brand-100/60" />
				<img
					src="/flyers/cafe-happy-hours.webp"
					alt=""
					className="absolute left-0 top-4 w-[230px] -rotate-3 rounded-2xl shadow-xl shadow-slate-900/15 ring-1 ring-black/5 sm:left-2 sm:w-[280px]"
				/>
				<div className="absolute bottom-0 right-0 sm:right-4">
					<PhoneMock />
				</div>
				<div className="absolute left-4 top-[300px] flex items-center gap-3 rounded-2xl bg-white p-3 pr-5 shadow-lg shadow-slate-900/10 ring-1 ring-slate-200 sm:left-10 sm:top-[372px]">
					<span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
						<TrendingUp size={18} />
					</span>
					<div>
						<p className="text-xs text-slate-500">QR scans this week</p>
						<p className="text-lg font-bold tabular-nums text-slate-900">
							38{" "}
							<span className="text-xs font-semibold text-emerald-600">
								+12
							</span>
						</p>
					</div>
				</div>
				<div className="absolute right-6 top-0 flex items-center gap-2 rounded-full bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-md ring-1 ring-slate-200 sm:right-10">
					<Instagram size={14} className="text-[#E1306C]" />
					<Facebook size={14} className="text-[#1877F2]" />
					Posted
				</div>
			</div>
		</div>
	</section>
);
