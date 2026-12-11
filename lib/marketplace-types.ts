export type CategoryId =
  | "planning"
  | "hosts"
  | "djs"
  | "musicians"
  | "shows"
  | "photo-video"
  | "decor"
  | "equipment"
  | "venues"
  | "catering"
  | "desserts"
  | "kids"
  | "beauty-fashion"
  | "entertainment"
  | "transport-rentals"
  | "other";

export type DirectoryCategory = {
  id: CategoryId;
  title: string;
  shortTitle: string;
  description: string;
  examples: string[];
  tone: string;
};

export type ProviderContact = {
  label: string;
  url: string;
  type: "vk" | "site" | "telegram" | "phone";
};

export type Provider = {
  id: string;
  name: string;
  categoryIds: CategoryId[];
  specialties: string[];
  city: string;
  coverage: string;
  description: string;
  priceLabel: string;
  contacts: ProviderContact[];
  services: string[];
  eventTypes: string[];
  cover: string;
  isPartner: boolean;
  verified: boolean;
  promoted?: boolean;
  updatedLabel: string;
};
