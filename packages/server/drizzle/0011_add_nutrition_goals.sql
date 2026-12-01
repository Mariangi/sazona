CREATE TABLE `nutrition_goals` (
	`user_id` integer PRIMARY KEY NOT NULL,
	`calories` integer NOT NULL,
	`protein` integer,
	`fat` integer,
	`carbs` integer,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`)
);
