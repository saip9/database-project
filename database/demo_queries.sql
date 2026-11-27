-- Read-only examples for confirming the data is usable by the existing pages.
-- These are not React integration or a completed search/report feature.
USE clash_royale;

-- Existing players page: Tag, Name, Clan, Level, Arena.
SELECT PLAYER.Player_tag, PLAYER.Player_name, CLAN.Clan_name,
       PLAYER.Collection_level, PLAYER.Arena
FROM PLAYER
LEFT JOIN CLAN ON PLAYER.Clan_tag = CLAN.Clan_tag
ORDER BY PLAYER.Collection_level DESC, PLAYER.Player_tag;

-- Example name lookup. In application code, bind user input as a parameter.
SELECT Player_tag, Player_name, Collection_level, Arena
FROM PLAYER
WHERE Player_name LIKE '%Knight%'
ORDER BY Player_name, Player_tag;

-- Player's cards; no unsupported card-level or deck columns are invented.
SELECT PLAYER.Player_tag, PLAYER.Player_name, CARD.Card_id, CARD.Card_name,
       CARD.Rarity, CARD.Elixir_cost, CARD.Max_evolution_level
FROM PLAYER_TO_CARD
JOIN PLAYER ON PLAYER_TO_CARD.Player_tag = PLAYER.Player_tag
JOIN CARD ON PLAYER_TO_CARD.Card_id = CARD.Card_id
WHERE PLAYER.Player_tag = '#P001'
ORDER BY CARD.Elixir_cost, CARD.Card_id;

-- Clan counts, including the empty clan.
SELECT CLAN.Clan_tag, CLAN.Clan_name, COUNT(PLAYER.Player_tag) AS player_count
FROM CLAN LEFT JOIN PLAYER ON CLAN.Clan_tag = PLAYER.Clan_tag
GROUP BY CLAN.Clan_tag, CLAN.Clan_name
ORDER BY player_count DESC, CLAN.Clan_tag;

-- Battle history with optional opponent. Battle_time is stored in UTC by convention.
SELECT BATTLE.Player_tag, BATTLE.Battle_time, BATTLE.elixir_Leaked,
       BATTLE.Arena, BATTLE.Game_Mode, BATTLE.Opponent_tag,
       OPPONENT.Player_name AS Opponent_name
FROM BATTLE LEFT JOIN PLAYER AS OPPONENT ON BATTLE.Opponent_tag = OPPONENT.Player_tag
WHERE BATTLE.Player_tag = '#P001'
ORDER BY BATTLE.Battle_time DESC;
