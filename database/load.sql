-- Original CSV-loading statements from submitted taskC.pdf, pages 3-4.
-- Run from this database/ directory. Enable LOCAL INFILE on client and server.
-- Load into empty tables only; do not use this to refresh existing application data.
USE clash_royale;
START TRANSACTION;

LOAD DATA LOCAL INFILE 'data/clan.csv'
INTO TABLE CLAN
CHARACTER SET utf8mb4
FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
LINES TERMINATED BY '\n'
IGNORE 1 LINES
(Clan_tag, Clan_name, Clan_score);

LOAD DATA LOCAL INFILE 'data/card.csv'
INTO TABLE CARD
CHARACTER SET utf8mb4
FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
LINES TERMINATED BY '\n'
IGNORE 1 LINES
(Card_id, Card_name, Rarity, Elixir_cost, Max_evolution_level);

LOAD DATA LOCAL INFILE 'data/player.csv'
INTO TABLE PLAYER
CHARACTER SET utf8mb4
FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
LINES TERMINATED BY '\n'
IGNORE 1 LINES
(Player_tag, Player_name, @clan_tag, Collection_level, Arena)
SET Clan_tag = NULLIF(@clan_tag, '');

LOAD DATA LOCAL INFILE 'data/battle.csv'
INTO TABLE BATTLE
CHARACTER SET utf8mb4
FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
LINES TERMINATED BY '\n'
IGNORE 1 LINES
(Player_tag, Battle_time, elixir_Leaked, Arena, Game_Mode, @opponent_tag)
SET Opponent_tag = NULLIF(@opponent_tag, '');

LOAD DATA LOCAL INFILE 'data/player_to_card.csv'
INTO TABLE PLAYER_TO_CARD
CHARACTER SET utf8mb4
FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'

LINES TERMINATED BY '\n'
IGNORE 1 LINES
(Player_tag, Card_id);

COMMIT;

SELECT 'CLAN' AS table_name, COUNT(*) AS row_count FROM CLAN
UNION ALL SELECT 'CARD', COUNT(*) FROM CARD
UNION ALL SELECT 'PLAYER', COUNT(*) FROM PLAYER
UNION ALL SELECT 'BATTLE', COUNT(*) FROM BATTLE
UNION ALL SELECT 'PLAYER_TO_CARD', COUNT(*) FROM PLAYER_TO_CARD;
