CREATE TABLE `user_goals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`goalType` enum('kd','win_rate','kills_per_game','win_streak') NOT NULL,
	`targetValue` decimal(8,3) NOT NULL,
	`currentValue` decimal(8,3) DEFAULT '0',
	`timePeriod` enum('weekly','monthly','season','all_time') NOT NULL DEFAULT 'weekly',
	`isActive` boolean NOT NULL DEFAULT true,
	`isCompleted` boolean NOT NULL DEFAULT false,
	`completedAt` timestamp,
	`milestonesReached` json,
	`startDate` timestamp NOT NULL DEFAULT (now()),
	`endDate` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `user_goals_id` PRIMARY KEY(`id`)
);
