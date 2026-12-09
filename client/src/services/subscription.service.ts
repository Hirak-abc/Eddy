import { api } from "./api";

export type SubscriptionStatus =
	| "PENDING"
	| "ACTIVE"
	| "PAST_DUE"
	| "CANCELLED"
	| "EXPIRED";

/** Amounts are in paise, as recorded from Razorpay. */
export interface SubscriptionSummary {
	id: string;
	planName: string;
	status: SubscriptionStatus;
	amountPaise: number;
	currency: string;
	interval: "MONTHLY" | "YEARLY";
	currentPeriodEnd: string | null;
}

export interface SubscriptionInvoice {
	id: string;
	amountPaise: number;
	currency: string;
	status: "PAID" | "FAILED" | "REFUNDED";
	periodStart: string;
	periodEnd: string;
	invoiceUrl: string | null;
	createdAt: string;
}

export interface BillingOverview {
	subscription: SubscriptionSummary | null;
	invoices: SubscriptionInvoice[];
}

export const formatMoney = (amountPaise: number, currency = "INR") =>
	new Intl.NumberFormat("en-IN", {
		style: "currency",
		currency,
		maximumFractionDigits: amountPaise % 100 === 0 ? 0 : 2,
	}).format(amountPaise / 100);

export const subscriptionService = {
	getBillingOverview: () => api.get<BillingOverview>("/subscription"),
};
