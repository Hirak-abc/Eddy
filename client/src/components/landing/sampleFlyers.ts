/**
 * Example flyers shown on the marketing site. They were designed for the site
 * (static images in /public/flyers); the shop names are illustrative.
 */
export interface SampleFlyer {
	src: string;
	title: string;
	shop: string;
}

export const SAMPLE_FLYERS: SampleFlyer[] = [
	{
		src: "/flyers/cafe-happy-hours.webp",
		title: "Coffee Happy Hours",
		shop: "Café",
	},
	{
		src: "/flyers/fashion-sale.webp",
		title: "End of Season Sale",
		shop: "Clothing store",
	},
	{
		src: "/flyers/restaurant-thali.webp",
		title: "Sunday Thali Feast",
		shop: "Restaurant",
	},
	{
		src: "/flyers/gym-membership.webp",
		title: "New Year Membership",
		shop: "Gym",
	},
	{
		src: "/flyers/bakery-croissant.webp",
		title: "Croissant Launch Week",
		shop: "Bakery",
	},
	{
		src: "/flyers/salon-nail-art.webp",
		title: "Glow-up Saturday",
		shop: "Salon",
	},
	{
		src: "/flyers/snacks-monsoon.webp",
		title: "Monsoon Samosa + Chai",
		shop: "Sweets & snacks",
	},
	{
		src: "/flyers/tea-winter-combo.webp",
		title: "Chai & Cookies Combo",
		shop: "Tea house",
	},
];
