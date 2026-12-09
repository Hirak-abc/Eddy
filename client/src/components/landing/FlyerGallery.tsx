import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { SectionHeading } from "./SectionHeading";
import { SAMPLE_FLYERS, type SampleFlyer } from "./sampleFlyers";

export const FlyerGallery = () => {
	const [open, setOpen] = useState<SampleFlyer | null>(null);

	useEffect(() => {
		if (!open) return;
		const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [open]);

	return (
		<section id="gallery" className="scroll-mt-20 bg-slate-50 py-20 sm:py-24">
			<div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
				<SectionHeading
					eyebrow="Flyer gallery"
					title="Flyers that look like a designer made them"
					description="A few examples for cafés, restaurants, salons, gyms and stores. Shop names are illustrative."
				/>

				<ul className="mt-14 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
					{SAMPLE_FLYERS.map((flyer) => (
						<li key={flyer.src}>
							<button
								type="button"
								onClick={() => setOpen(flyer)}
								className="group block w-full text-left focus-visible:outline-none"
								aria-label={`View ${flyer.title} flyer`}
							>
								<div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200 transition-shadow group-hover:shadow-lg group-focus-visible:ring-2 group-focus-visible:ring-brand-500">
									<img
										src={flyer.src}
										alt={`${flyer.title} — example flyer for a ${flyer.shop.toLowerCase()}`}
										loading="lazy"
										width={864}
										height={1080}
										className="aspect-[4/5] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
									/>
								</div>
								<p className="mt-3 truncate text-sm font-semibold text-slate-900">
									{flyer.title}
								</p>
								<p className="text-xs text-slate-500">{flyer.shop}</p>
							</button>
						</li>
					))}
				</ul>
			</div>

			{open && (
				<div
					role="dialog"
					aria-modal="true"
					aria-label={open.title}
					className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
				>
					<button
						type="button"
						aria-label="Close preview"
						className="absolute inset-0 cursor-default"
						onClick={() => setOpen(null)}
					/>
					<div className="relative">
						<img
							src={open.src}
							alt={open.title}
							className="max-h-[86vh] w-auto max-w-full rounded-xl shadow-2xl"
						/>
						<button
							type="button"
							onClick={() => setOpen(null)}
							aria-label="Close preview"
							className="absolute -right-3 -top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-700 shadow-lg hover:bg-slate-100"
						>
							<X size={18} />
						</button>
					</div>
				</div>
			)}
		</section>
	);
};
