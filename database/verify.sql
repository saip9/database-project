-- Read-only verification. Each row count should match expected_rows on fresh fixtures.
USE clash_royale;
SELECT VERSION() AS mysql_version;
SELECT 'CLAN' AS table_name, COUNT(*) AS actual_rows, 6 AS expected_rows FROM CLAN
UNION ALL SELECT 'CARD', COUNT(*), 16 FROM CARD
UNION ALL SELECT 'PLAYER', COUNT(*), 20 FROM PLAYER
UNION ALL SELECT 'BATTLE', COUNT(*), 40 FROM BATTLE
UNION ALL SELECT 'PLAYER_TO_CARD', COUNT(*), 120 FROM PLAYER_TO_CARD;

-- All orphan counts below must be 0.
SELECT 'PLAYER.Clan_tag' AS foreign_key_column, COUNT(*) AS orphan_count
FROM PLAYER LEFT JOIN CLAN ON PLAYER.Clan_tag = CLAN.Clan_tag
WHERE PLAYER.Clan_tag IS NOT NULL AND CLAN.Clan_tag IS NULL
UNION ALL
SELECT 'BATTLE.Player_tag', COUNT(*)
FROM BATTLE LEFT JOIN PLAYER ON BATTLE.Player_tag = PLAYER.Player_tag
WHERE PLAYER.Player_tag IS NULL
UNION ALL
SELECT 'BATTLE.Opponent_tag', COUNT(*)
FROM BATTLE LEFT JOIN PLAYER ON BATTLE.Opponent_tag = PLAYER.Player_tag
WHERE BATTLE.Opponent_tag IS NOT NULL AND PLAYER.Player_tag IS NULL
UNION ALL
SELECT 'PLAYER_TO_CARD.Player_tag', COUNT(*)
FROM PLAYER_TO_CARD LEFT JOIN PLAYER ON PLAYER_TO_CARD.Player_tag = PLAYER.Player_tag
WHERE PLAYER.Player_tag IS NULL
UNION ALL
SELECT 'PLAYER_TO_CARD.Card_id', COUNT(*)
FROM PLAYER_TO_CARD LEFT JOIN CARD ON PLAYER_TO_CARD.Card_id = CARD.Card_id
WHERE CARD.Card_id IS NULL;

-- These must be the five foreign keys from the submitted schema.
SELECT TABLE_NAME, CONSTRAINT_NAME, REFERENCED_TABLE_NAME, UPDATE_RULE, DELETE_RULE
FROM information_schema.REFERENTIAL_CONSTRAINTS
WHERE CONSTRAINT_SCHEMA = 'clash_royale'
ORDER BY TABLE_NAME, CONSTRAINT_NAME;

-- Confirm all storage engines support the transactional application and rollback tests.
SELECT TABLE_NAME, ENGINE
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = 'clash_royale' AND TABLE_TYPE = 'BASE TABLE'
ORDER BY TABLE_NAME;
