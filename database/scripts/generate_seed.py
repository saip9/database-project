#!/usr/bin/env python3
"""Generate the portable INSERT loader from the five CSV files, or check it is current."""
from __future__ import annotations
import argparse
import sys
from pathlib import Path
from validate_data import DATABASE_DIR, MANIFEST, NULLABLE, UINT_LIMITS, load_fixtures, validate


def sql_string(value: str) -> str:
    # Apostrophes are escaped by doubling. Backslashes use hex conversion so the
    # literal remains correct with or without MySQL's NO_BACKSLASH_ESCAPES mode.
    if '\\' in value:
        return "CONVERT(X'" + value.encode('utf-8').hex() + "' USING utf8mb4)"
    return "'" + value.replace("'", "''") + "'"


def render_seed(base_dir: Path = DATABASE_DIR) -> str:
    fixtures = load_fixtures(base_dir)
    validate(fixtures)
    output = [
        '-- GENERATED from data/*.csv by scripts/generate_seed.py. Do not edit independently.',
        '-- Synthetic classroom test data, NOT a current or official Clash Royale dataset.',
        '-- Fresh, empty tables only. No DELETE, TRUNCATE, REPLACE, or INSERT IGNORE is used.',
        'SET NAMES utf8mb4;',
        'USE clash_royale;',
        'START TRANSACTION;', '',
    ]
    for table, spec in MANIFEST['tables'].items():
        columns = spec['columns']
        output.append(f"INSERT INTO {table} ({', '.join(columns)}) VALUES")
        values = []
        for row in fixtures[table]:
            converted = []
            for col in columns:
                value = row[col]
                if value == '' and (table, col) in NULLABLE:
                    converted.append('NULL')
                elif col in UINT_LIMITS.get(table, {}) or (table == 'BATTLE' and col == 'elixir_Leaked'):
                    converted.append(value)
                else:
                    converted.append(sql_string(value))
            values.append('    (' + ', '.join(converted) + ')')
        output.append(',\n'.join(values) + ';')
        output.append('')
    output.extend(['COMMIT;', '', '-- Expected counts: CLAN=6, CARD=16, PLAYER=20, BATTLE=40, PLAYER_TO_CARD=120.',
        "SELECT 'CLAN' AS table_name, COUNT(*) AS row_count FROM CLAN",
        "UNION ALL SELECT 'CARD', COUNT(*) FROM CARD",
        "UNION ALL SELECT 'PLAYER', COUNT(*) FROM PLAYER",
        "UNION ALL SELECT 'BATTLE', COUNT(*) FROM BATTLE",
        "UNION ALL SELECT 'PLAYER_TO_CARD', COUNT(*) FROM PLAYER_TO_CARD;", ''])
    return '\n'.join(output)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Fail rather than rewrite if seed.sql is stale')
    args = parser.parse_args()
    try:
        generated = render_seed()
        target = DATABASE_DIR / 'seed.sql'
        if args.check:
            if not target.exists() or target.read_text(encoding='utf-8') != generated:
                raise ValueError('seed.sql differs from CSV fixtures; run generate_seed.py')
            print('PASS seed.sql exactly matches the validated CSV fixtures')
        else:
            target.write_text(generated, encoding='utf-8')
            print(f'Generated {target}')
        return 0
    except (OSError, ValueError) as exc:
        print(f'FAIL {exc}', file=sys.stderr)
        return 1


if __name__ == '__main__':
    raise SystemExit(main())
