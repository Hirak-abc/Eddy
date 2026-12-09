import { QrCode, Send, Store } from "lucide-react";
import { SectionHeading } from "./SectionHeading";

const STEPS = [
	{
		icon: Store,
		title: "Set up your shop",
		body: "Add your shop details and photos. Eddy gives you a printable QR standee for your counter.",
	},
	{
		icon: Send,
		title: "Create and post flyers",
		body: "Generate an offer flyer with AI in a minute, then publish it to Instagram and Facebook or schedule it.",
	},
	{
		icon: QrCode,
		title: "Customers visit and scan",
		body: "Shoppers scan your QR, earn coins, spin for rewards and redeem coupons. You see every visit in your dashboard.",
	},
];

export const HowItWorksSection = () => (
	<section id="how-it-works" className="scroll-mt-20 bg-white py-20 sm:py-24">
		<div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
			<SectionHeading
				eyebrow="How it works"
				title="From a flyer to a customer at your counter"
				description="Eddy connects your online promotions with real visits to your shop."
			/>
			<ol className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-3">
				{STEPS.map(({ icon: Icon, title, body }, i) => (
					<li
						key={title}
						className="relative rounded-2xl border border-slate-200 bg-white p-6"
					>
						<div className="flex items-center gap-3">
							<span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-600 text-white">
								<Icon size={20} />
							</span>
							<span className="text-sm font-semibold text-brand-600">
								Step {i + 1}
							</span>
						</div>
						<h3 className="mt-5 text-lg font-semibold text-slate-900">
							{title}
						</h3>
						<p className="mt-2 text-sm leading-relaxed text-slate-600">
							{body}
						</p>
					</li>
				))}
			</ol>
		</div>
	</section>
);
