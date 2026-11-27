# Verification at delivery

## Status

**Implementation prepared and live Docker/MySQL acceptance testing passed.** The pull request still requires team acceptance and issue closeout.

| Check actually performed | Result |
|---|---|
| `create.sql` compared with the submitted Task C PDF, ignoring only comments/whitespace | PASS |
| `load.sql` compared with the submitted Task C PDF, ignoring only comments/whitespace | PASS |
| Five CSV headers, 202 row counts, required fixture values, lengths, numeric bounds and timestamps | PASS |
| Fixture primary keys, unique card names and all five FK reference sets | PASS |
| Regenerated `seed.sql` compared byte-for-byte with committed file | PASS |
| 31 offline unit tests | PASS |
| Python compilation | PASS |
| MySQL server creation and seeding | PASS |
| MySQL `LOAD DATA LOCAL INFILE` execution | NOT RUN |
| Live MySQL constraint/cascade/readback suite | PASS (46 checks) |
| Docker startup | PASS (MySQL 8.4.13) |
| React application connectivity or CRUD | OUT OF SCOPE |
| Push/pull request/close private GitHub issue | NOT PERFORMED |

The initial authoring attempt could not find a MySQL client/server. A later Docker-based acceptance run used MySQL 8.4.13 and passed all 46 live checks. The recorded run is in `test-results-local.json`; `runtime-test-attempt.json` preserves the earlier unsuccessful attempt.

One offline unit test used an in-memory SQLite database solely as an independent parser for portable INSERT quoting/CSV round-tripping and fixture FK relationships. The MySQL-specific declarations were adapted only inside that test. This does **not** validate MySQL UNSIGNED behavior, collations, CHECK enforcement, LOCAL INFILE parsing, or server startup. The delivered implementation remains MySQL SQL, not a SQLite application.

## Evidence

- `schema-comparison.json`: exact source-baseline comparisons.
- `fixture-validation.txt`: actual offline fixture validation output.
- `offline-tests.txt`: actual output of all 31 unit tests.
- `runtime-test-attempt.json`: initial unsuccessful runtime-test attempt.
- `test-results-local.json`: successful Docker/MySQL 8.4.13 acceptance report.

## Required local acceptance run

From the team repository root, against a new or empty local MySQL database:

```sh
python database/scripts/setup.py --host 127.0.0.1 --port 3306 --user root
python database/scripts/test_mysql.py --host 127.0.0.1 --port 3306 --user root --report database/test-results-local.json
```

The runner requires the exact freshly seeded data, then tests foreign keys, primary/unique constraints, negative values, deletion/update propagation, and final readback. Mutation tests use transactions that are rolled back. A successful run exits with code 0 and records `runtime_status: PASS` in the new local report.

For the optional Docker route, follow `database/README.md` and run the test command with `--docker` after startup. Do not run the native setup command on an already auto-initialized container.

Only after the real acceptance run passes, push the contribution and complete the issue closeout checklist.
