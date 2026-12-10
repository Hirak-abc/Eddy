import { api } from "./api";

export const REVIEW_COMMENT_MAX_LENGTH = 500;

export interface OwnerReview {
	id: string;
	customerId: string;
	customerName: string;
	rating: number;
	comment: string | null;
	createdAt: string;
}

export interface CustomerReview {
	id: string;
	businessId: string;
	businessName: string;
	rating: number;
	comment: string | null;
	createdAt: string;
}

export const reviewService = {
	/** Customer: review the shop from a verified scan (one review per scan). */
	create: (body: { scanId: string; rating: number; comment?: string }) =>
		api.post<{ review: { id: string; businessName: string; rating: number } }>(
			"/reviews",
			body,
		),

	/** Customer: has this scan been reviewed already? */
	getForScan: (scanId: string) =>
		api.get<{ review: { id: string; rating: number } | null }>(
			`/reviews/scan/${encodeURIComponent(scanId)}`,
		),

	/** Customer: their own reviews, newest first. */
	listMine: () => api.get<{ reviews: CustomerReview[] }>("/reviews/mine"),

	/** Owner: reviews of their shop, newest first. */
	listForOwner: () => api.get<{ reviews: OwnerReview[] }>("/reviews/owner"),
};
