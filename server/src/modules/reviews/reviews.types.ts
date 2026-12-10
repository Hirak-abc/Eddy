export interface CreatedReview {
  id: string;
  businessName: string;
  rating: number;
  comment: string | null;
  createdAt: string;
}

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

export interface ScanReviewStatus {
  id: string;
  rating: number;
}
