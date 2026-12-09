import type { LucideIcon } from "lucide-react";
import {
	BarChart3,
	CalendarClock,
	Coins,
	Facebook,
	Instagram,
	QrCode,
	Sparkles,
	Ticket,
	TrendingUp,
} from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { SectionHeading } from "./SectionHeading";

const Tile = ({
	icon: Icon,
	title,
	body,
	children,
	className,
}: {
	icon: LucideIcon;
	title: string;
	body: string;
	children?: ReactNode;
	className?: string;
}) => (
	<div
		className={cn(
			"flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white",
			className,
		)}
	>
		<div className="p-6">
			<span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
				<Icon size={19} />
			</span>
			<h3 className="mt-4 text-base font-semibold text-slate-900">{title}</h3>
			<p className="mt-1.5 text-sm leading-relaxed text-slate-600">{body}</p>
		</div>
		{children && <div className="mt-auto px-6 pb-6">{children}</div>}
	</div>
);

const TREND_CHIPS = [
	"Monsoon snacks",
	"Diwali gifting",
	"Weekend brunch",
	"Exam season",
	"Wedding season",
];

const BARS = [40, 55, 35, 70, 60, 85, 75];
const DAYS = ["M", "T", "W", "T", "F", "S", "S"];

export const FeaturesSection = () => (
	<section id="features" className="scroll-mt-20 bg-slate-50 py-20 sm:py-24">
		<div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
			<SectionHeading
				eyebrow="Features"
				title="Everything a local shop needs to grow"
				description="Marketing, publishing and customer rewards in one simple app."
			/>

			<div className="mt-14 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
				<Tile
					icon={Sparkles}
					title="AI flyer generation"
					body="Describe your offer and Eddy designs a ready-to-post flyer with captions and hashtags. No design skills needed."
					className="md:col-span-2"
				>
					<div className="flex gap-3">
						{[
							"/flyers/restaurant-thali.webp",
							"/flyers/gym-membership.webp",
							"/flyers/bakery-croissant.webp",
						].map((src, i) => (
							<img
								key={src}
								src={src}
								alt=""
								loading="lazy"
								className={cn(
									"w-1/3 rounded-xl ring-1 ring-black/5",
									i === 2 && "hidden sm:block",
								)}
							/>
						))}
					</div>
				</Tile>

				<Tile
					icon={TrendingUp}
					title="Trend-based ideas"
					body="Automatic flyers pick up what's trending in India, so your posts feel timely — festivals, seasons and more."
				>
					<div className="flex flex-wrap gap-2">
						{TREND_CHIPS.map((chip) => (
							<span
								key={chip}
								className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700"
							>
								{chip}
							</span>
						))}
					</div>
				</Tile>

				<Tile
					icon={CalendarClock}
					title="Post or schedule"
					body="Publish to Instagram and Facebook right away, or schedule posts for the best time."
				>
					<div className="space-y-2">
						{[
							{
								icon: Instagram,
								color: "text-[#E1306C]",
								when: "Today, 6:00 PM",
							},
							{
								icon: Facebook,
								color: "text-[#1877F2]",
								when: "Sat, 11:00 AM",
							},
						].map(({ icon: Icon, color, when }) => (
							<div
								key={when}
								className="flex items-center gap-2.5 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600 ring-1 ring-slate-200"
							>
								<Icon size={15} className={color} />
								<span className="font-medium text-slate-800">
									Weekend offer
								</span>
								<span className="ml-auto tabular-nums">{when}</span>
							</div>
						))}
					</div>
				</Tile>

				<Tile
					icon={QrCode}
					title="Counter QR standee"
					body="Customers scan your QR to check in. Each customer can scan up to 3 times a day — Eddy enforces it."
				>
					<div className="flex items-center gap-3 rounded-xl bg-brand-600 p-3 text-white">
						<span className="flex h-12 w-12 items-center justify-center rounded-lg bg-white text-brand-700">
							<QrCode size={28} />
						</span>
						<span className="text-sm font-semibold leading-tight">
							Scan & earn
							<br />
							<span className="font-normal text-brand-100">at the counter</span>
						</span>
					</div>
				</Tile>

				<Tile
					icon={Coins}
					title="Coins, spins & streaks"
					body="Scans unlock a spin wheel and coins worth ₹1 each. Daily streaks earn bonus coins."
				>
					<div className="grid grid-cols-3 gap-2 text-center">
						{[
							{ d: "5 days", c: "+10" },
							{ d: "20 days", c: "+15" },
							{ d: "30 days", c: "+20" },
						].map(({ d, c }) => (
							<div
								key={d}
								className="rounded-lg bg-emerald-50 py-2 ring-1 ring-emerald-100"
							>
								<p className="text-sm font-bold text-emerald-700">{c}</p>
								<p className="text-[11px] text-emerald-800/70">{d}</p>
							</div>
						))}
					</div>
				</Tile>

				<Tile
					icon={Ticket}
					title="Flyer coupons"
					body="Every flyer can carry a one-time coupon code, valid for 96 hours and checked at your counter."
				>
					<div className="flex items-center justify-between rounded-xl border-2 border-dashed border-brand-200 px-4 py-3">
						<span className="font-mono text-sm font-bold tracking-widest text-brand-700">
							BREW25
						</span>
						<span className="text-xs text-slate-500">valid 96 hrs</span>
					</div>
				</Tile>

				<Tile
					icon={BarChart3}
					title="Simple analytics"
					body="See scans, coupon redemptions and repeat customers at a glance — no spreadsheets."
					className="md:col-span-2"
				>
					<div className="flex h-28 items-end gap-2 sm:gap-3">
						{BARS.map((h, i) => (
							<div
								key={`${DAYS[i]}-${h}`}
								className="flex h-full flex-1 flex-col items-center gap-1.5"
							>
								<div className="flex w-full flex-1 items-end">
									<div
										className="w-full rounded-md bg-brand-500/80"
										style={{ height: `${h}%` }}
									/>
								</div>
								<span className="text-[11px] text-slate-400">{DAYS[i]}</span>
							</div>
						))}
					</div>
				</Tile>
			</div>
		</div>
	</section>
);
