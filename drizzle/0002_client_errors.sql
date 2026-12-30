CREATE TABLE IF NOT EXISTS `client_errors` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` text,
	`anonymous_id` text,
	`session_id` text,
	`source` text NOT NULL,
	`severity` text DEFAULT 'error' NOT NULL,
	`message` text NOT NULL,
	`stack` text DEFAULT '' NOT NULL,
	`route` text DEFAULT '' NOT NULL,
	`release` text DEFAULT '' NOT NULL,
	`platform` text DEFAULT 'web' NOT NULL,
	`user_agent` text DEFAULT '' NOT NULL,
	`context` text DEFAULT '{}' NOT NULL,
	`fingerprint` text DEFAULT '' NOT NULL,
	`occurred_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `client_errors_time_idx` ON `client_errors` (`occurred_at`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `client_errors_fingerprint_idx` ON `client_errors` (`fingerprint`,`occurred_at`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `client_errors_source_idx` ON `client_errors` (`source`,`occurred_at`);