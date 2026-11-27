-- Schema transcribed from submitted Phase 3 taskC.pdf, pages 1-2.
-- No tables are dropped. Run only against a new or empty clash_royale database.
CREATE DATABASE IF NOT EXISTS clash_royale CHARACTER SET utf8mb4;
USE clash_royale;

CREATE TABLE CLAN (
      Clan_tag VARCHAR(20) NOT NULL,
      Clan_name VARCHAR(100) NOT NULL,
      Clan_score INT UNSIGNED NOT NULL,
      PRIMARY KEY (Clan_tag)
) ENGINE = InnoDB;

CREATE TABLE PLAYER (
      Player_tag VARCHAR(20) NOT NULL,
      Player_name VARCHAR(100) NOT NULL,
      Clan_tag VARCHAR(20) DEFAULT NULL,
      Collection_level INT UNSIGNED NOT NULL,
      Arena VARCHAR(100) NOT NULL,
      PRIMARY KEY (Player_tag),
      CONSTRAINT fk_player_clan
              FOREIGN KEY (Clan_tag) REFERENCES CLAN (Clan_tag)
              ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE = InnoDB;

CREATE TABLE CARD (
      Card_id INT UNSIGNED NOT NULL,
      Card_name VARCHAR(100) NOT NULL,
      Rarity VARCHAR(30) NOT NULL,
      Elixir_cost TINYINT UNSIGNED NOT NULL,
      Max_evolution_level TINYINT UNSIGNED NOT NULL,
      PRIMARY KEY (Card_id),
      UNIQUE (Card_name)
) ENGINE = InnoDB;

CREATE TABLE BATTLE (
     Player_tag VARCHAR(20) NOT NULL,
     Battle_time DATETIME(3) NOT NULL,
     elixir_Leaked DECIMAL(8, 2) NOT NULL CHECK (elixir_Leaked >= 0),
     Arena VARCHAR(100) NOT NULL,
     Game_Mode VARCHAR(100) NOT NULL,
     Opponent_tag VARCHAR(20) DEFAULT NULL,
     PRIMARY KEY (Player_tag, Battle_time),
     CONSTRAINT fk_battle_player

             FOREIGN KEY (Player_tag) REFERENCES PLAYER (Player_tag)
             ON DELETE CASCADE ON UPDATE CASCADE,
      CONSTRAINT fk_battle_opponent
             FOREIGN KEY (Opponent_tag) REFERENCES PLAYER (Player_tag)
             ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE = InnoDB;

CREATE TABLE PLAYER_TO_CARD (
      Player_tag VARCHAR(20) NOT NULL,
      Card_id INT UNSIGNED NOT NULL,
      PRIMARY KEY (Player_tag, Card_id),
      CONSTRAINT fk_player_to_card_player
             FOREIGN KEY (Player_tag) REFERENCES PLAYER (Player_tag)
             ON DELETE CASCADE ON UPDATE CASCADE,
      CONSTRAINT fk_player_to_card_card
             FOREIGN KEY (Card_id) REFERENCES CARD (Card_id)
             ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE = InnoDB;
