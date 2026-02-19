CREATE TABLE `quiz_answers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sessionId` int NOT NULL,
	`questionNumber` int NOT NULL,
	`loreEntryId` varchar(64) NOT NULL,
	`category` varchar(64) NOT NULL,
	`questionType` enum('multiple_choice','true_false','fill_blank') NOT NULL,
	`questionText` text NOT NULL,
	`correctAnswer` text NOT NULL,
	`userAnswer` text,
	`isCorrect` boolean DEFAULT false,
	`pointsEarned` int DEFAULT 0,
	`timeSpentSeconds` int DEFAULT 0,
	`answeredAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `quiz_answers_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `quiz_leaderboard` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`userName` varchar(256),
	`totalScore` int NOT NULL DEFAULT 0,
	`accuracy` decimal(5,2) DEFAULT '0.00',
	`quizzesCompleted` int NOT NULL DEFAULT 0,
	`rank` varchar(64) DEFAULT 'Kinderguardian',
	`lastQuizAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `quiz_leaderboard_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `quiz_sessions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`difficulty` enum('acolyte','knight','wizard') NOT NULL DEFAULT 'acolyte',
	`totalQuestions` int NOT NULL DEFAULT 10,
	`correctAnswers` int NOT NULL DEFAULT 0,
	`score` int NOT NULL DEFAULT 0,
	`timeSpentSeconds` int DEFAULT 0,
	`status` enum('in_progress','completed','abandoned') NOT NULL DEFAULT 'in_progress',
	`startedAt` timestamp NOT NULL DEFAULT (now()),
	`completedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `quiz_sessions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `quiz_stats` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`totalQuizzes` int NOT NULL DEFAULT 0,
	`totalQuestions` int NOT NULL DEFAULT 0,
	`totalCorrect` int NOT NULL DEFAULT 0,
	`totalScore` int NOT NULL DEFAULT 0,
	`highestScore` int NOT NULL DEFAULT 0,
	`longestStreak` int NOT NULL DEFAULT 0,
	`currentStreak` int NOT NULL DEFAULT 0,
	`acolyteQuizzes` int NOT NULL DEFAULT 0,
	`knightQuizzes` int NOT NULL DEFAULT 0,
	`wizardQuizzes` int NOT NULL DEFAULT 0,
	`categoryMastery` json,
	`rank` enum('Kinderguardian','Lightbearer','Risen','Guardian','Veteran','Lore Scholar','Chronicler','Lore Master') NOT NULL DEFAULT 'Kinderguardian',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `quiz_stats_id` PRIMARY KEY(`id`),
	CONSTRAINT `quiz_stats_userId_unique` UNIQUE(`userId`)
);
