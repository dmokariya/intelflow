CREATE TABLE IF NOT EXISTS `push_subscriptions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`endpoint` text NOT NULL,
	`user_id` text,
	`anonymous_id` text,
	`p256dh` text NOT NULL,
	`auth` text NOT NULL,
	`platform` text DEFAULT 'web' NOT NULL,
	`tz_offset_minutes` integer DEFAULT 330 NOT NULL,
	`daily` integer DEFAULT 1 NOT NULL,
	`topics` integer DEFAULT 1 NOT NULL,
	`breaking` integer DEFAULT 1 NOT NULL,
	`streak` integer DEFAULT 0 NOT NULL,
	`daily_time` text DEFAULT '07:30' NOT NULL,
	`quiet_start` text DEFAULT '22:00' NOT NULL,
	`quiet_end` text DEFAULT '07:00' NOT NULL,
	`last_daily_date` text DEFAULT '' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `push_subscriptions_endpoint_unique` ON `push_subscriptions` (`endpoint`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `push_subs_user_idx` ON `push_subscriptions` (`user_id`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `push_subs_daily_idx` ON `push_subscriptions` (`daily`,`updated_at`);