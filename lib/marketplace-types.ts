export type CategoryId =
  | "venues"
  | "entertainment"
  | "food"
  | "decor"
  | "media"
  | "equipment"
  | "logistics";

export type RequestStatus =
  | "submitted"
  | "awaiting_vendors"
  | "partially_confirmed"
  | "confirmed"
  | "needs_replacement"
  | "completed"
  | "cancelled";

export type Service = {
  id: string;
  title: string;
  provider: string;
  category: CategoryId;
  summary: string;
  priceFrom: number;
  duration: string;
  coverage: string;
  inclusions: string[];
  accent: string;
  glyph: string;
  image?: string;
  isPartner?: boolean;
  providerUrl?: string;
  priceOnRequest?: boolean;
  bookingMode?: "instant" | "request";
  pricing?: {
    model: "hourly" | "per_guest";
    unitPrice: number;
    unitLabel: string;
    minQuantity: number;
    maxQuantity: number;
    defaultQuantity: number;
  };
  addOns?: Array<{
    id: string;
    title: string;
    price: number;
    priceMode: "flat" | "per_unit";
  }>;
};

export type Review = {
  id: string;
  provider: string;
  orderId: string;
  author: string;
  rating: number;
  text: string;
  createdAt: string;
  verified: boolean;
};

export type AvailabilityState = "available" | "busy" | "request";

export type EventDraft = {
  eventType: string;
  date: string;
  guests: number;
  childAge: number;
  budget: number;
  district: string;
  categories: CategoryId[];
};

export type DemoInquiry = {
  id: string;
  createdAt: string;
  customer: string;
  event: string;
  date: string;
  total: number;
  itemCount: number;
  status: RequestStatus;
};

export type VendorResponseStatus =
  | "awaiting"
  | "confirmed"
  | "declined"
  | "replacement";

export type DemoVendorResponse = {
  id: string;
  inquiryId: string;
  service: string;
  provider: string;
  priceFrom: number;
  respondBy: string;
  status: VendorResponseStatus;
};
