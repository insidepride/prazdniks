import { sql } from "drizzle-orm";
import { integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const companyApplications = sqliteTable("company_applications", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  profileType: text("profile_type").notNull().default("company"),
  category: text("category").notNull(),
  specialties: text("specialties").notNull().default(""),
  city: text("city").notNull(),
  coverage: text("coverage").notNull().default(""),
  eventTypes: text("event_types").notNull().default(""),
  contact: text("contact").notNull(),
  description: text("description").notNull().default(""),
  services: text("services").notNull().default(""),
  priceLabel: text("price_label").notNull().default(""),
  vkUrl: text("vk_url").notNull().default(""),
  phone: text("phone").notNull().default(""),
  websiteUrl: text("website_url").notNull().default(""),
  telegramUrl: text("telegram_url").notNull().default(""),
  portfolioUrl: text("portfolio_url").notNull().default(""),
  status: text("status").notNull().default("new"),
  consentAt: text("consent_at").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const userFavorites = sqliteTable("user_favorites", {
  userId: text("user_id").notNull(),
  providerId: text("provider_id").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [primaryKey({ columns: [table.userId, table.providerId] })]);
