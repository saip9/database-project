# Clash Royale database setup

## What this completes

This folder supplies the implementation for issue #2, **Create SQL database and populate it with test data**. It does not connect the React application or implement application CRUD.

| Table | Test records |
|---|---:|
| `CLAN` | 6 |
| `CARD` | 16 |
| `PLAYER` | 20 |
| `BATTLE` | 40 |
| `PLAYER_TO_CARD` | 120 |
| **Total** | **202** |

The table and column names, types, primary keys, unique key, foreign keys, and deletion/update actions follow the submitted **Phase 3 `taskC.pdf`**, not older drafts. See [source notes](docs/SOURCE_NOTES.md).

All rows are **synthetic classroom fixtures**, not a live API export or an authoritative game dataset. Tags, card IDs, names, levels, scores, rarity/cost/evolution values, and timestamps are test values. No API key or internet data source is needed to load them. Battle timestamps use UTC by convention; `DATETIME(3)` itself does not store a time zone.

## Choose ONE setup route

Use an existing local **Oracle MySQL** installation when available. The schema's enforced `CHECK` constraint needs MySQL 8.0.16 or newer; MySQL 8.4 LTS is the recommended target. A database server must be running; MySQL Workbench alone is only a client. MariaDB is not the runtime used for this project's verification target.

### A. Native MySQL: recommended guarded setup

Requires Python 3.10+ and the `mysql` command-line client. No Python packages are required.

From the **team repository root**:

```sh
python database/scripts/validate_data.py
python database/scripts/setup.py --host 127.0.0.1 --port 3306 --user root
python database/scripts/test_mysql.py --host 127.0.0.1 --port 3306 --user root --report database/test-results-local.json
```

Use `python3` instead of `python` where appropriate. Enter your existing local MySQL password when prompted; do not paste it into a commit or chat.

If `mysql` is not on PATH, supply its full path to BOTH database commands. Windows example:

```powershell
python database/scripts/setup.py --mysql "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe" --user root
python database/scripts/test_mysql.py --mysql "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe" --user root --report database/test-results-local.json
```

The setup script refuses to run if `clash_royale` already has any tables. It never drops, truncates, or overwrites team data. If tables already exist, stop and determine whether issue #2 has already been implemented before loading anything. Use a separate clean local test server for an independent reproduction. If DDL fails halfway, some empty tables may remain because MySQL DDL is not one rollbackable transaction; inspect them rather than blindly retrying or deleting them.

The default loader is `seed.sql`, which uses ordinary `INSERT` statements generated from the CSVs. It avoids `LOCAL INFILE` permissions and works with the same schema and records.

### B. Existing MySQL Workbench: no Python required for initial load

Use this only on a new/empty local `clash_royale` database. Do not continue past SQL errors, and do not run the loader twice.

1. Connect Workbench to your running local MySQL server.
2. Run this preflight query. It must return `0`:

   ```sql
   SELECT COUNT(*)
   FROM information_schema.TABLES
   WHERE TABLE_SCHEMA = 'clash_royale';
   ```

3. Open and execute `create.sql` in full. Confirm it finishes without errors.
4. Open and execute **either `seed.sql` or `load.sql`, not both**. `seed.sql` is the simpler choice.
5. Execute `verify.sql`. Counts must be 6, 16, 20, 40, and 120; all orphan counts must be 0.
6. Run `scripts/test_mysql.py` from route A when possible to test negative inputs and cascading behavior. Workbench read-only verification is not the full automated constraint suite.

Do not select a different active schema and assume that changes the target: these files explicitly use `clash_royale`.

### C. Optional Docker server: isolated local database

This route needs Docker with Compose installed and running. It does not require a native MySQL installation. It has not been executed in the authoring environment.

From the `database/` directory:

```sh
# Copy .env.example to .env. Replace the password placeholder before the next command.
docker compose up -d --wait
python scripts/test_mysql.py --docker --report test-results-local.json
```

The container initializes the schema and INSERT seed automatically. **Do not run `setup.py` afterward.**

From your computer, this server is at `127.0.0.1:3307`, database `clash_royale`. Inside the container it listens on 3306. The host port is deliberately different from a typical native server so the two can coexist. The port is bound only to your own computer, not the public network.

Initialization scripts run only for a new, empty Docker volume. A second `up` starts the same data; it does not reload the seed. `docker compose down` stops/removes the container but retains the data volume. Do not remove volumes containing data you need.

## Original CSV-loading route

`load.sql` preserves the submitted CSV-loading statements. Run it from **this `database/` directory** so paths such as `data/clan.csv` resolve correctly. Use the committed LF line endings; do not resave the CSVs with Windows CRLF without updating the loader.

For a fresh database, run the guarded setup with `--csv` instead of the default INSERT route:

```sh
python scripts/setup.py --csv --host 127.0.0.1 --port 3306 --user root
```

`LOAD DATA LOCAL INFILE` requires permission on BOTH the trusted local server and the client. The script enables the client option only for this route; it does not change server-wide settings. The MySQL administrator may temporarily enable the server setting with `SET GLOBAL local_infile = ON;`, then restore its previous setting afterward. Prefer the INSERT route when this permission is unavailable.

MySQL can downgrade some `LOAD DATA LOCAL` input problems to warnings. Therefore, the CSV setup validates the files first, treats reported warnings as a failed verification, checks row counts, and should be followed by the exact-readback MySQL test suite. No foreign keys are disabled.

## Files

| File | Purpose |
|---|---|
| `create.sql` | Submitted five-table schema, transcribed into an executable file |
| `data/*.csv` | Five synthetic input files with matching column headers |
| `load.sql` | Submitted `LOAD DATA LOCAL INFILE` implementation |
| `seed.sql` | Equivalent portable INSERT loader generated from the CSVs |
| `verify.sql` | Read-only row counts, orphan checks, engines, and FK actions |
| `demo_queries.sql` | Read-only JOIN/search examples for checking usable data |
| `scripts/setup.py` | Version/preflight checks followed by create and load |
| `scripts/test_mysql.py` | Live readback, constraint rejection, cascade, and rollback tests |
| `scripts/validate_data.py` | Offline CSV/schema-value checks |
| `scripts/generate_seed.py` | Regenerate the INSERT loader; `--check` detects stale output |
| `tests/test_offline.py` | Tests of the fixture validator and SQL literal generator |
| `docs/TEST_RESULTS.md` | What was actually tested before delivery and what remains |

## Useful demo cases already in the data

There are three players without a clan, one clan without players, five players without cards, and five battles with an unknown opponent. Two players share the name `KnightRider` but have different primary-key tags. Names include an apostrophe, comma, double quotes, and non-ASCII text. These are deliberate test cases, not invalid records.

The ownership table contains eight cards each for fifteen players. This is sample ownership data, **not a new deck schema or an enforced eight-card business rule**.

## Hand off to the teammate working on issue #3

Give them this `database/` folder and the actual local connection settings. The database name is `clash_royale`; table names are uppercase. On case-sensitive systems, `PLAYER` is not the same table identifier as `player`.

Use the existing columns exactly:

```text
CLAN(Clan_tag, Clan_name, Clan_score)
PLAYER(Player_tag, Player_name, Clan_tag, Collection_level, Arena)
CARD(Card_id, Card_name, Rarity, Elixir_cost, Max_evolution_level)
BATTLE(Player_tag, Battle_time, elixir_Leaked, Arena, Game_Mode, Opponent_tag)
PLAYER_TO_CARD(Player_tag, Card_id)
```

There is no separate player `Level`, `Trophies`, league, deck, or ownership-level column. The existing page's “Level” display should use `Collection_level`. Get the clan name by joining `PLAYER.Clan_tag` to `CLAN.Clan_tag`; a LEFT JOIN preserves clanless players. The backend owner should create/use appropriate application credentials and keep them server-side, not in browser code or committed `.env` files. Root is only the local setup/test account in the examples.

## Rechecking after edits

```sh
python scripts/validate_data.py
python scripts/generate_seed.py --check
python -m unittest discover -s tests -p "test_offline.py" -v
```

If you intentionally edit a CSV, update the expected manifest counts when necessary and run `generate_seed.py` without `--check`. Keep both loading routes in sync. Run live tests immediately after a clean seed, before anyone edits data through the application: the suite intentionally expects the exact supplied demo rows.

**Passing offline tests does not mean MySQL execution or application integration was tested.** Read the recorded verification status before closing issue #2.
