-- Tables of the last release on MariaDB, after migration 20261119120000_remember_poker_deck.
CREATE TABLE `AuthRefreshToken` (
  `hash` varchar(64) NOT NULL,
  `session_id` varchar(191) NOT NULL,
  `used_at` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`hash`),
  KEY `AuthRefreshToken_session_id_idx` (`session_id`),
  CONSTRAINT `AuthRefreshToken_session_id_fkey` FOREIGN KEY (`session_id`) REFERENCES `AuthSession` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE `AuthSession` (
  `id` varchar(191) NOT NULL,
  `user_id` varchar(191) NOT NULL,
  `expires_at` datetime(3) NOT NULL,
  `revoked_at` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `AuthSession_expires_at_idx` (`expires_at`),
  KEY `AuthSession_user_id_fkey` (`user_id`),
  CONSTRAINT `AuthSession_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `User` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE `Board` (
  `team_id` varchar(191) NOT NULL,
  `default_column_id` varchar(191) NOT NULL,
  PRIMARY KEY (`team_id`),
  CONSTRAINT `Board_team_id_fkey` FOREIGN KEY (`team_id`) REFERENCES `Team` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE `BoardColumn` (
  `id` varchar(191) NOT NULL,
  `team_id` varchar(191) NOT NULL,
  `order` int(11) NOT NULL,
  `name` varchar(191) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `BoardColumn_team_id_fkey` (`team_id`),
  CONSTRAINT `BoardColumn_team_id_fkey` FOREIGN KEY (`team_id`) REFERENCES `Board` (`team_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE `Invite` (
  `id` varchar(191) NOT NULL,
  `email` varchar(191) NOT NULL,
  `team_id` varchar(191) NOT NULL,
  `from` varchar(191) NOT NULL,
  `role` enum('ADMIN','USER','OWNER') NOT NULL DEFAULT 'USER',
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `Invite_team_id_email_key` (`team_id`,`email`),
  KEY `Invite_from_fkey` (`from`),
  CONSTRAINT `Invite_from_fkey` FOREIGN KEY (`from`) REFERENCES `User` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `Invite_team_id_fkey` FOREIGN KEY (`team_id`) REFERENCES `Team` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE `OAuthState` (
  `hash` varchar(64) NOT NULL,
  `binding_hash` varchar(64) NOT NULL,
  `expires_at` datetime(3) NOT NULL,
  PRIMARY KEY (`hash`),
  KEY `OAuthState_expires_at_idx` (`expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE `PokerDeck` (
  `id` varchar(191) NOT NULL,
  `team_id` varchar(191) NOT NULL,
  `name` varchar(191) NOT NULL,
  `cards` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`cards`)),
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  KEY `PokerDeck_team_id_idx` (`team_id`),
  CONSTRAINT `PokerDeck_team_id_fkey` FOREIGN KEY (`team_id`) REFERENCES `Team` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE `ReflectionCard` (
  `id` varchar(191) NOT NULL,
  `user_id` varchar(191) NOT NULL,
  `team_id` varchar(191) NOT NULL,
  `text` text NOT NULL,
  PRIMARY KEY (`id`),
  KEY `ReflectionCard_user_id_fkey` (`user_id`),
  KEY `ReflectionCard_team_id_fkey` (`team_id`),
  CONSTRAINT `ReflectionCard_team_id_fkey` FOREIGN KEY (`team_id`) REFERENCES `Team` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `ReflectionCard_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `User` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE `Retrospective` (
  `id` varchar(191) NOT NULL,
  `team_id` varchar(191) NOT NULL,
  `date` datetime(3) NOT NULL,
  `is_running` tinyint(1) NOT NULL,
  `room_state` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`room_state`)),
  PRIMARY KEY (`id`),
  KEY `Retrospective_team_id_fkey` (`team_id`),
  CONSTRAINT `Retrospective_team_id_fkey` FOREIGN KEY (`team_id`) REFERENCES `Team` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE `Task` (
  `id` varchar(191) NOT NULL,
  `description` text NOT NULL,
  `owner_id` varchar(191) DEFAULT NULL,
  `retro_id` varchar(191) DEFAULT NULL,
  `team_id` varchar(191) NOT NULL,
  `column_id` varchar(191) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  KEY `Task_Board_team_id_fkey` (`team_id`),
  KEY `Task_column_id_fkey` (`column_id`),
  KEY `Task_retro_id_fkey` (`retro_id`),
  KEY `Task_owner_id_fkey` (`owner_id`),
  CONSTRAINT `Task_Board_team_id_fkey` FOREIGN KEY (`team_id`) REFERENCES `Board` (`team_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `Task_column_id_fkey` FOREIGN KEY (`column_id`) REFERENCES `BoardColumn` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `Task_owner_id_fkey` FOREIGN KEY (`owner_id`) REFERENCES `User` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `Task_retro_id_fkey` FOREIGN KEY (`retro_id`) REFERENCES `Retrospective` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `Task_team_id_fkey` FOREIGN KEY (`team_id`) REFERENCES `Team` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE `Team` (
  `id` varchar(191) NOT NULL,
  `name` varchar(191) NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `invite_key` varchar(191) DEFAULT NULL,
  `poker_deck_id` varchar(191) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `Team_invite_key_key` (`invite_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE `TeamUsers` (
  `team_id` varchar(191) NOT NULL,
  `user_id` varchar(191) NOT NULL,
  `role` enum('ADMIN','USER','OWNER') NOT NULL DEFAULT 'USER',
  UNIQUE KEY `TeamUsers_team_id_user_id_key` (`team_id`,`user_id`),
  KEY `TeamUsers_user_id_fkey` (`user_id`),
  CONSTRAINT `TeamUsers_team_id_fkey` FOREIGN KEY (`team_id`) REFERENCES `Team` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `TeamUsers_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `User` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE `User` (
  `id` varchar(191) NOT NULL,
  `nick` varchar(191) NOT NULL,
  `email` varchar(191) NOT NULL,
  `avatar_link` text NOT NULL,
  `google_id` varchar(191) NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `User_google_id_key` (`google_id`),
  UNIQUE KEY `User_email_key` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE `WarmupLink` (
  `id` varchar(191) NOT NULL,
  `team_id` varchar(191) NOT NULL,
  `name` varchar(191) NOT NULL,
  `description` text DEFAULT NULL,
  `url` text NOT NULL,
  PRIMARY KEY (`id`),
  KEY `WarmupLink_team_id_fkey` (`team_id`),
  CONSTRAINT `WarmupLink_team_id_fkey` FOREIGN KEY (`team_id`) REFERENCES `Team` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
