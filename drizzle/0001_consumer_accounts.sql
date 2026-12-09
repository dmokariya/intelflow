CREATE TABLE IF NOT EXISTS `user_events` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` text,
	`anonymous_id` text,
	`session_id` text,
	`event_name` text NOT NULL,
	`story_id` text,
	`topic` text,
	`properties` text DEFAULT '{}' NOT NULL,
	`occurred_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `events_time_idx` ON `user_events` (`occurred_at`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `events_user_idx` ON `user_events` (`user_id`,`occurred_at`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `events_name_idx` ON `user_events` (`event_name`,`occurred_at`);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `user_saves` (
	`user_id` text NOT NULL,
	`story_id` text NOT NULL,
	`story_json` text NOT NULL,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`user_id`, `story_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `users` (
	`id` text PRIMARY KEY NOT NULL,
	`google_sub` text NOT NULL,
	`email` text NOT NULL,
	`name` text DEFAULT '' NOT NULL,
	`title` text DEFAULT '' NOT NULL,
	`photo` text DEFAULT '' NOT NULL,
	`interests` text DEFAULT '[]' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`last_seen_at` integer NOT NULL,
	`deleted_at` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `users_google_sub_unique` ON `users` (`google_sub`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `users_email_idx` ON `users` (`email`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `users_last_seen_idx` ON `users` (`last_seen_at`);