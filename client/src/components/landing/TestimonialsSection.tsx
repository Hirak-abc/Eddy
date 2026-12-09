import { Quote, Star } from "lucide-react";
import { SectionHeading } from "./SectionHeading";

const testimonials = [
	{
		id: 1,
		name: "Aman Verma",
		role: "Founder",
		company: "Dhypicare",
		quote:
			"Eddy has made our workflow much easier and more efficient. From research and editing to posting, it handles everything seamlessly, saving us a lot of time and effort. It has truly helped us optimize our work and boost productivity!",
		// image: '',
		rating: 5,
	},
	{
		id: 2,
		name: "Priyanshu",
		role: "Owner",
		company: "Priyanshu Pharmacy",
		quote:
			"Eddy has made managing our pharmacy's marketing much easier. From creating promotional content to editing and posting updates, everything is now quick and hassle-free. It saves us valuable time and helps us reach more customers effortlessly!",
		image:
			"https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop&auto=format&q=80",
		rating: 5,
	},
	{
		id: 3,
		name: "Ravi Ranjan Kumar",
		role: "Owner",
		company: "",
		quote:
			"The trend-based content suggestions are incredible. Our promotions feel current and relevant to our audience every time.",
		//image: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&h=100&fit=crop&auto=format&q=80',
		rating: 5,
	},
];

const initials = (name: string) =>
	name
		.split(" ")
		.map((p) => p[0])
		.slice(0, 2)
		.join("")
		.toUpperCase();

export const TestimonialsSection = () => (
	<section className="bg-slate-50 py-20 sm:py-24">
		<div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
			<SectionHeading eyebrow="Testimonials" title="What shop owners say" />
			<div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-3">
				{testimonials.map((t) => (
					<figure
						key={t.id}
						className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 sm:p-7"
					>
						<div className="flex items-center justify-between">
							<div
								className="flex gap-0.5"
								role="img"
								aria-label={`${t.rating} out of 5 stars`}
							>
								{Array.from(
									{ length: t.rating },
									(_, i) => `${t.id}-star-${i}`,
								).map((key) => (
									<Star
										key={key}
										size={16}
										className="fill-amber-400 text-amber-400"
									/>
								))}
							</div>
							<Quote size={22} className="text-brand-200" />
						</div>
						<blockquote className="mt-5 flex-1 text-[15px] leading-relaxed text-slate-700">
							“{t.quote}”
						</blockquote>
						<figcaption className="mt-6 flex items-center gap-3 border-t border-slate-100 pt-5">
							<span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-50 text-sm font-semibold text-brand-700">
								{initials(t.name)}
							</span>
							<span>
								<span className="block text-sm font-semibold text-slate-900">
									{t.name}
								</span>
								<span className="block text-xs text-slate-500">
									{[t.role, t.company].filter(Boolean).join(", ")}
								</span>
							</span>
						</figcaption>
					</figure>
				))}
			</div>
		</div>
	</section>
);
