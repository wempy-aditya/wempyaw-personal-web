CREATE TABLE `admin_users` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`legacy_id` int,
	`email` varchar(255) NOT NULL,
	`username` varchar(100) NOT NULL,
	`password_hash` varchar(255) NOT NULL,
	`display_name` varchar(255) NOT NULL,
	`role` enum('admin','editor') NOT NULL DEFAULT 'admin',
	`status` enum('active','inactive') NOT NULL DEFAULT 'active',
	`avatar_path` varchar(500),
	`created_at` datetime(3) NOT NULL,
	`updated_at` datetime(3) NOT NULL,
	CONSTRAINT `admin_users_id` PRIMARY KEY(`id`),
	CONSTRAINT `admin_users_legacy_id_unique` UNIQUE(`legacy_id`),
	CONSTRAINT `admin_users_email_unique` UNIQUE(`email`),
	CONSTRAINT `admin_users_username_unique` UNIQUE(`username`)
);
--> statement-breakpoint
CREATE TABLE `blog_posts` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`legacy_id` int,
	`title` varchar(255) NOT NULL,
	`excerpt` text NOT NULL,
	`cover_image_path` varchar(500),
	`published_at` datetime(3),
	`external_url` varchar(500),
	`legacy_comment_count` int unsigned NOT NULL DEFAULT 0,
	`status` enum('draft','published','archived') NOT NULL DEFAULT 'published',
	`created_at` datetime(3) NOT NULL,
	`updated_at` datetime(3) NOT NULL,
	CONSTRAINT `blog_posts_id` PRIMARY KEY(`id`),
	CONSTRAINT `blog_posts_legacy_id_unique` UNIQUE(`legacy_id`)
);
--> statement-breakpoint
CREATE TABLE `contact_messages` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`legacy_id` int,
	`sender_name` varchar(255) NOT NULL,
	`sender_email` varchar(320) NOT NULL,
	`subject` varchar(255) NOT NULL,
	`body` text NOT NULL,
	`status` enum('unread','responded','archived') NOT NULL DEFAULT 'unread',
	`created_at` datetime(3) NOT NULL,
	`updated_at` datetime(3) NOT NULL,
	CONSTRAINT `contact_messages_id` PRIMARY KEY(`id`),
	CONSTRAINT `contact_messages_legacy_id_unique` UNIQUE(`legacy_id`)
);
--> statement-breakpoint
CREATE TABLE `content_entries` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`legacy_id` int,
	`section` varchar(32) NOT NULL,
	`field_key` varchar(100) NOT NULL,
	`value` text NOT NULL,
	`description` varchar(255),
	`created_at` datetime(3) NOT NULL,
	`updated_at` datetime(3) NOT NULL,
	CONSTRAINT `content_entries_id` PRIMARY KEY(`id`),
	CONSTRAINT `content_entries_legacy_id_unique` UNIQUE(`legacy_id`),
	CONSTRAINT `content_section_field_unique` UNIQUE(`section`,`field_key`)
);
--> statement-breakpoint
CREATE TABLE `media_assets` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`legacy_path` varchar(500),
	`storage_path` varchar(500) NOT NULL,
	`mime_type` varchar(100) NOT NULL,
	`file_size` bigint unsigned NOT NULL,
	`alt_text` varchar(255),
	`created_at` datetime(3) NOT NULL,
	`updated_at` datetime(3) NOT NULL,
	CONSTRAINT `media_assets_id` PRIMARY KEY(`id`),
	CONSTRAINT `media_assets_legacy_path_unique` UNIQUE(`legacy_path`),
	CONSTRAINT `media_assets_storage_path_unique` UNIQUE(`storage_path`)
);
--> statement-breakpoint
CREATE TABLE `portfolio_items` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`legacy_id` int,
	`title` varchar(255) NOT NULL,
	`image_path` varchar(500),
	`project_url` varchar(500),
	`category` varchar(100),
	`sort_order` int NOT NULL DEFAULT 0,
	`published` boolean NOT NULL DEFAULT true,
	`created_at` datetime(3) NOT NULL,
	`updated_at` datetime(3) NOT NULL,
	CONSTRAINT `portfolio_items_id` PRIMARY KEY(`id`),
	CONSTRAINT `portfolio_items_legacy_id_unique` UNIQUE(`legacy_id`)
);
--> statement-breakpoint
CREATE TABLE `resume_entries` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`legacy_id` int,
	`type` enum('education','experience') NOT NULL,
	`title` varchar(255) NOT NULL,
	`period_label` varchar(100) NOT NULL,
	`description` text NOT NULL,
	`color_token` varchar(100),
	`sort_order` int NOT NULL DEFAULT 0,
	`created_at` datetime(3) NOT NULL,
	`updated_at` datetime(3) NOT NULL,
	CONSTRAINT `resume_entries_id` PRIMARY KEY(`id`),
	CONSTRAINT `resume_entries_legacy_id_unique` UNIQUE(`legacy_id`)
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`admin_user_id` bigint unsigned NOT NULL,
	`token_hash` char(64) NOT NULL,
	`expires_at` datetime(3) NOT NULL,
	`revoked_at` datetime(3),
	`created_at` datetime(3) NOT NULL,
	`last_seen_at` datetime(3) NOT NULL,
	CONSTRAINT `sessions_id` PRIMARY KEY(`id`),
	CONSTRAINT `sessions_token_hash_unique` UNIQUE(`token_hash`)
);
--> statement-breakpoint
CREATE TABLE `testimonials` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`legacy_id` int,
	`author_name` varchar(255) NOT NULL,
	`body` text NOT NULL,
	`avatar_path` varchar(500),
	`published` boolean NOT NULL DEFAULT true,
	`created_at` datetime(3) NOT NULL,
	`updated_at` datetime(3) NOT NULL,
	CONSTRAINT `testimonials_id` PRIMARY KEY(`id`),
	CONSTRAINT `testimonials_legacy_id_unique` UNIQUE(`legacy_id`)
);
--> statement-breakpoint
CREATE INDEX `contact_messages_status_idx` ON `contact_messages` (`status`);--> statement-breakpoint
CREATE INDEX `contact_messages_created_idx` ON `contact_messages` (`created_at`);--> statement-breakpoint
CREATE INDEX `sessions_user_idx` ON `sessions` (`admin_user_id`);--> statement-breakpoint
CREATE INDEX `sessions_expiry_idx` ON `sessions` (`expires_at`);