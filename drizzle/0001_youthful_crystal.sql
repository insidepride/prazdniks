ALTER TABLE `company_applications` ADD `profile_type` text DEFAULT 'company' NOT NULL;--> statement-breakpoint
ALTER TABLE `company_applications` ADD `specialties` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `company_applications` ADD `coverage` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `company_applications` ADD `event_types` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `company_applications` ADD `services` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `company_applications` ADD `price_label` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `company_applications` ADD `vk_url` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `company_applications` ADD `phone` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `company_applications` ADD `website_url` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `company_applications` ADD `telegram_url` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `company_applications` ADD `portfolio_url` text DEFAULT '' NOT NULL;