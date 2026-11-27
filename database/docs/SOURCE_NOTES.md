# Source baseline and implementation decisions

## Project sources

1. [Submitted Phase 3 taskC.pdf](https://drive.google.com/file/d/1lk_T-W05_U3Wg7Xte_jnPP-AUmaOHqX-/view), pages 1-2 (`create.sql`) and 3-4 (`load.sql`). This is the executable schema/loader baseline. The downloaded PDF's SHA-256 is recorded in `source-sha256.txt`.
2. [Submitted Phase 3 taskA.pdf](https://drive.google.com/file/d/1vR6KxnvCKFkh571zP6uIs3El-5G3GyJV/view), final five-table 3NF schema and foreign-key rules. It confirms the same entities and keys and does not add trophy/league columns.
3. [Database Project Phase 2 - Group 10](https://docs.google.com/document/d/1xmv1hBu2mFByt5dCooeBGzRYJMcirtsw9pwqn7Cge1g/edit), earlier design and referential actions. The later submitted Task C uses different physical lengths/types; those later choices were preserved.
4. CS 4347 Database Project Description, Fall 2026, page 3: prepare `create.sql`, data files, and `load.sql`; dummy data is permitted. Page 4 covers the later application demonstration.
5. Issue #2's title, “Create SQL database and populate it with test data,” is visible in the supplied screenshot. The private issue body/current code could not be read through the GitHub connection. The linked issue #3 concerns application connectivity, which is outside this contribution.

## What was preserved, not silently redesigned

- Database: `clash_royale`, default character set `utf8mb4`.
- Five InnoDB tables; names, column order, data types, nullability, primary keys and the unique card-name constraint match Task C.
- `BATTLE` has primary key `(Player_tag, Battle_time)` and `DATETIME(3)`, not an invented `Battle_id`.
- `PLAYER_TO_CARD` has only `(Player_tag, Card_id)` as both columns and its composite primary key.
- `Clan_score` has no explicit default in Task C. The older Phase 2 document mentioned a zero default; this implementation does **not** silently add that default. Callers should supply a score.
- Tag fields use `VARCHAR(20)` and names/arena fields the lengths in Task C, rather than older Phase 2 lengths.
- Existing `ON DELETE SET NULL`, `ON DELETE CASCADE`, and `ON UPDATE CASCADE` choices are retained, including the two different player references in `BATTLE`.
- No triggers, trophy/league tables, new business-rule limits, auth tables or frontend files are added.
- PDF page breaks and indentation were normalized. A text-extraction artifact joining `fk_battle_player` to `FOREIGN KEY` was a page-boundary issue, not evidence that the PDF's SQL was wrong. The original page visibly ends after the constraint name.

## New implementation material

The shared Phase 3 submission folder listed taskA.pdf, taskB.pdf and taskC.pdf, not the CSV data files referenced by the loader. This contribution therefore creates new, deterministic synthetic fixtures; it does not claim to recover or replace a teammate's unavailable data.

`seed.sql`, verification SQL, Python helper scripts, unit tests, Docker configuration and handoff instructions are new implementation work. The INSERT and CSV routes load the same data. The main DDL and original CSV loader are preserved separately.

A few deliberately strict checks belong to the fixture validator, not the schema: for example, the fixtures use nonempty required strings and exactly three fractional timestamp digits. Do not infer additional application constraints from those fixture-format checks. The schema itself remains unchanged.

## Technical references consulted

- [MySQL LOAD DATA statement](https://dev.mysql.com/doc/refman/8.4/en/load-data.html): LOCAL file paths, CSV interpretation, and warnings/error handling.
- [MySQL local-file security](https://dev.mysql.com/doc/refman/8.4/en/load-data-local-security.html): client/server opt-in and safe handling of LOCAL INFILE.
- [MySQL client options](https://dev.mysql.com/doc/refman/8.4/en/mysql-command-options.html): local loading and CLI options.
- [MySQL generic binary installation](https://dev.mysql.com/doc/refman/8.4/en/binary-installation.html): runtime installation attempt.

No game statistics were researched or represented as current facts. No external API was required for the fixtures.
