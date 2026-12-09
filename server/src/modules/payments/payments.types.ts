export type SubscriptionStatus =
  | "PENDING"
  | "ACTIVE"
  | "PAST_DUE"
  | "CANCELLED"
  | "EXPIRED";

export type InvoiceStatus = "PAID" | "FAILED" | "REFUNDED";

/** Amounts are in paise, as Razorpay reports them. */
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
  status: InvoiceStatus;
  periodStart: string;
  periodEnd: string;
  invoiceUrl: string | null;
  createdAt: string;
}

export interface BillingOverview {
  subscription: SubscriptionSummary | null;
  invoices: SubscriptionInvoice[];
}
