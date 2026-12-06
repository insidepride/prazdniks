export type CategoryId =
  | "planning"
  | "hosts-music"
  | "shows"
  | "photo-video"
  | "venues"
  | "food"
  | "decor"
  | "equipment"
  | "rentals"
  | "transport"
  | "beauty"
  | "fashion"
  | "print-gifts"
  | "kids"
  | "staff"
  | "weddings"
  | "corporate"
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
  cover: string;
  isPartner: boolean;
  verified: boolean;
  promoted?: boolean;
  updatedLabel: string;
};
