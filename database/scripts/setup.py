#!/usr/bin/env python3
"""Create and populate a fresh clash_royale database. Refuse to touch existing tables."""
from __future__ import annotations
import argparse
import sys
from generate_seed import render_seed
from mysql_support import DatabaseError, add_connection_args, connect
from validate_data import DATABASE_DIR, MANIFEST, load_fixtures, validate


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    add_connection_args(parser)
    parser.add_argument('--csv', action='store_true', help='Use original load.sql (requires local_infile enabled on server)')
    args = parser.parse_args()
    try:
        validate(load_fixtures())
        if (DATABASE_DIR/'seed.sql').read_text(encoding='utf-8') != render_seed():
            raise DatabaseError('seed.sql is stale; run scripts/generate_seed.py first')
        with connect(args, local_infile=args.csv) as db:
            print('Connected to MySQL', db.require_supported_version())
            count = db.query("SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA = 'clash_royale';")
            if count != '0':
                raise DatabaseError('clash_royale already contains tables. Nothing was changed. Do not overwrite team data; use verify.sql or test a separate clean local server.')
            charset = db.query("SELECT DEFAULT_CHARACTER_SET_NAME FROM information_schema.SCHEMATA WHERE SCHEMA_NAME = 'clash_royale';")
            if charset and charset != 'utf8mb4':
                raise DatabaseError('Existing empty clash_royale database is not utf8mb4; resolve this explicitly before setup.')
            if args.csv and db.query('SELECT @@GLOBAL.local_infile;') != '1':
                raise DatabaseError('Server local_infile is disabled. Use the default INSERT loader, or enable local_infile on your trusted local server for the CSV route.')
            db.execute((DATABASE_DIR/'create.sql').read_text(encoding='utf-8'))
            loader = 'load.sql' if args.csv else 'seed.sql'
            loaded = db.execute((DATABASE_DIR/loader).read_text(encoding='utf-8'))
            print(loaded.stdout.strip())
            for table, spec in MANIFEST['tables'].items():
                actual = db.query(f'USE clash_royale; SELECT COUNT(*) FROM {table};')
                if actual != str(spec['expected_rows']):
                    raise DatabaseError(f'{table}: expected {spec["expected_rows"]} rows, found {actual}')
            print('PASS schema creation and all five row counts')
            print('Next: run scripts/test_mysql.py with the same connection options.')
        return 0
    except (OSError, ValueError, DatabaseError, EOFError) as exc:
        print(f'FAIL {exc}', file=sys.stderr)
        return 1


if __name__ == '__main__':
    raise SystemExit(main())
