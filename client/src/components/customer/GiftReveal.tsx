import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { type CouponOffer, describeOffer } from "@/services/coupon.service";

const SHAKE_MS = 1550;
const AUTO_CLOSE_MS = 6000;
const CONFETTI_COLORS = ["#10b981", "#f59e0b", "#6366f1", "#ec4899", "#0ea5e9", "#f43f5e"];

type Piece = { x: number; y: number; r: number; color: string; delay: number; wide: boolean };

const makeConfetti = (): Piece[] =>
	Array.from({ length: 42 }, (_, i) => {
		const angle = (Math.PI * 2 * i) / 42 + Math.random() * 0.4;
		const distance = 120 + Math.random() * 160;
		return {
			x: Math.cos(angle) * distance,
			y: Math.sin(angle) * distance - 60,
			r: Math.random() * 720 - 360,
			color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
			delay: Math.random() * 120,
			wide: i % 3 === 0,
		};
	});

const prefersReducedMotion = () =>
	typeof window !== "undefined" &&
	window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * Full-screen moment after a coupon is claimed: a gift box shakes, opens with
 * confetti and reveals the offer. Closes itself after a few seconds.
 */
export const GiftReveal = ({
	offer,
	businessName,
	onClose,
}: {
	offer: CouponOffer | null;
	businessName: string;
	onClose: () => void;
}) => {
	const [opened, setOpened] = useState(prefersReducedMotion);
	const [confetti] = useState(makeConfetti);

	useEffect(() => {
		if (opened) return;
		try {
			navigator.vibrate?.([70, 50, 70, 50, 70, 50, 140]);
		} catch {
			// Vibration is optional (unsupported on iOS and desktop).
		}
		const timer = window.setTimeout(() => setOpened(true), SHAKE_MS);
		return () => window.clearTimeout(timer);
	}, [opened]);

	useEffect(() => {
		if (!opened) return;
		const timer = window.setTimeout(onClose, AUTO_CLOSE_MS);
		return () => window.clearTimeout(timer);
	}, [opened, onClose]);

	useEffect(() => {
		const onKey = (event: KeyboardEvent) => {
			if (event.key === "Escape") onClose();
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [onClose]);

	const label = describeOffer(offer);

	return (
		<div
			role="dialog"
			aria-modal="true"
			aria-label="Your coupon offer"
			className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-6 backdrop-blur-sm"
		>
			<button
				type="button"
				aria-label="Close"
				onClick={onClose}
				className="absolute right-4 top-4 rounded-full p-2 text-white/80 hover:bg-white/10 hover:text-white"
			>
				<X size={22} />
			</button>

			<div className="relative flex h-80 w-full max-w-sm items-center justify-center">
				{/* Gift box */}
				<div
					aria-hidden="true"
					className={opened ? "gift-box-away absolute" : "gift-pop absolute"}
				>
					<div className={opened ? "" : "gift-shake"}>
						<div className={opened ? "gift-lid-off relative z-10" : "relative z-10"}>
							{/* Bow */}
							<div className="absolute -top-7 left-1/2 flex -translate-x-1/2 gap-1">
								<span className="h-8 w-8 -rotate-45 rounded-full rounded-br-none border-[6px] border-amber-300" />
								<span className="h-8 w-8 rotate-45 rounded-full rounded-bl-none border-[6px] border-amber-300" />
							</div>
							<div className="relative h-10 w-48 rounded-md bg-brand-500 shadow-lg">
								<span className="absolute inset-y-0 left-1/2 w-6 -translate-x-1/2 bg-amber-300" />
							</div>
						</div>
						<div className="relative mx-auto -mt-1 h-32 w-44 rounded-b-lg bg-brand-600 shadow-2xl">
							<span className="absolute inset-y-0 left-1/2 w-6 -translate-x-1/2 bg-amber-300" />
						</div>
					</div>
					{!opened && (
						<p className="mt-6 text-center text-sm font-semibold text-white/90">
							Opening your gift…
						</p>
					)}
				</div>

				{/* Confetti */}
				{opened && (
					<div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
						{confetti.map((piece, index) => (
							<span
								// biome-ignore lint/suspicious/noArrayIndexKey: static decorative list
								key={index}
								className="gift-confetti absolute rounded-[2px]"
								style={
									{
										width: piece.wide ? 12 : 7,
										height: piece.wide ? 6 : 12,
										backgroundColor: piece.color,
										animationDelay: `${piece.delay}ms`,
										"--confetti-x": `${piece.x}px`,
										"--confetti-y": `${piece.y}px`,
										"--confetti-r": `${piece.r}deg`,
									} as React.CSSProperties
								}
							/>
						))}
					</div>
				)}

				{/* Offer */}
				{opened && (
					<div className="gift-offer-in relative z-10 w-full rounded-2xl bg-white p-6 text-center shadow-2xl">
						<p className="text-xs font-bold uppercase tracking-wider text-brand-600">
							You got
						</p>
						<p className="mt-2 break-words text-3xl font-extrabold tracking-tight text-slate-900">
							{label}
						</p>
						<p className="mt-2 text-sm text-slate-500">at {businessName}</p>
						<p className="mt-4 text-xs leading-relaxed text-slate-500">
							It's saved in My Coupons. At the shop, tap <strong>Request</strong> so
							the owner can apply it.
						</p>
						<Button type="button" onClick={onClose} className="mt-5 w-full">
							Got it
						</Button>
					</div>
				)}
			</div>
		</div>
	);
};
