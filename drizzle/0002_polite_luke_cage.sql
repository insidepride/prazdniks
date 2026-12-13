CREATE TABLE `user_favorites` (
	`user_id` text NOT NULL,
	`provider_id` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	PRIMARY KEY(`user_id`, `provider_id`)
);
