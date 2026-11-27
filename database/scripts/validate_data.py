#!/usr/bin/env python3
"""Validate the synthetic CSV fixtures offline; no MySQL or third-party modules needed."""
from __future__ import annotations
import argparse
import csv
import json
import re
import sys
from datetime import datetime
from decimal import Decimal, InvalidOperation
from pathlib import Path

DATABASE_DIR = Path(__file__).resolve().parents[1]
MANIFEST = json.loads((DATABASE_DIR / 'tests' / 'manifest.json').read_text(encoding='utf-8'))
PRIMARY_KEYS = {'CLAN': ('Clan_tag',), 'CARD': ('Card_id',), 'PLAYER': ('Player_tag',),
                'BATTLE': ('Player_tag', 'Battle_time'), 'PLAYER_TO_CARD': ('Player_tag', 'Card_id')}
NULLABLE = {('PLAYER', 'Clan_tag'), ('BATTLE', 'Opponent_tag')}
TEXT_LENGTHS = {
    'CLAN': {'Clan_tag': 20, 'Clan_name': 100},
    'CARD': {'Card_name': 100, 'Rarity': 30},
    'PLAYER': {'Player_tag': 20, 'Player_name': 100, 'Clan_tag': 20, 'Arena': 100},
    'BATTLE': {'Player_tag': 20, 'Arena': 100, 'Game_Mode': 100, 'Opponent_tag': 20},
    'PLAYER_TO_CARD': {'Player_tag': 20},
}
UINT_LIMITS = {'CLAN': {'Clan_score': 4294967295},
               'CARD': {'Card_id': 4294967295, 'Elixir_cost': 255, 'Max_evolution_level': 255},
               'PLAYER': {'Collection_level': 4294967295},
               'PLAYER_TO_CARD': {'Card_id': 4294967295}}
FOREIGN_KEYS = [('PLAYER', 'Clan_tag', 'CLAN', 'Clan_tag'),
                ('BATTLE', 'Player_tag', 'PLAYER', 'Player_tag'),
                ('BATTLE', 'Opponent_tag', 'PLAYER', 'Player_tag'),
                ('PLAYER_TO_CARD', 'Player_tag', 'PLAYER', 'Player_tag'),
                ('PLAYER_TO_CARD', 'Card_id', 'CARD', 'Card_id')]


def require(condition: bool, message: str) -> None:
    if not condition:
        raise ValueError(message)


def load_fixtures(base_dir: Path = DATABASE_DIR) -> dict[str, list[dict[str, str]]]:
    result = {}
    for table, spec in MANIFEST['tables'].items():
        path = base_dir / spec['file']
        require(path.is_file(), f'Missing required file: {path}')
        raw = path.read_bytes()
        require(b'\r' not in raw, f'{path.name}: use LF line endings, as required by load.sql')
        with path.open(encoding='utf-8', newline='') as stream:
            reader = csv.DictReader(stream, strict=True)
            require(reader.fieldnames == spec['columns'], f'{path.name}: wrong CSV header/order')
            rows = list(reader)
        for number, row in enumerate(rows, 2):
            require(None not in row and None not in row.values(),
                    f'{path.name}:{number}: incorrect number of fields')
        result[table] = rows
    return result


def validate(fixtures: dict[str, list[dict[str, str]]], *, exact_counts: bool = True) -> list[str]:
    """Validate fixture contents, not application input or the live MySQL engine."""
    messages = []
    require(set(fixtures) == set(MANIFEST['tables']), 'Expected exactly five fixture tables')
    for table, spec in MANIFEST['tables'].items():
        rows = fixtures[table]
        if exact_counts:
            require(len(rows) == spec['expected_rows'], f'{table}: wrong row count')
        seen = set()
        for number, row in enumerate(rows, 2):
            require(set(row) == set(spec['columns']), f'{table}:{number}: column mismatch')
            for col, value in row.items():
                require(isinstance(value, str), f'{table}.{col}: expected a CSV string')
                require(not any(ord(char) < 32 for char in value), f'{table}.{col}: embedded control character')
                # Empty nullable foreign keys are the documented CSV representation for NULL.
                if (table, col) not in NULLABLE:
                    require(value != '', f'{table}.{col}: empty required fixture value')
            key = tuple(row[col] for col in PRIMARY_KEYS[table])
            require(key not in seen, f'{table}: duplicate primary key {key}')
            seen.add(key)
            for col, length in TEXT_LENGTHS.get(table, {}).items():
                require(len(row[col]) <= length, f'{table}.{col}: exceeds VARCHAR({length})')
            for col, maximum in UINT_LIMITS.get(table, {}).items():
                value = row[col]
                require(bool(re.fullmatch(r'0|[1-9][0-9]*', value)), f'{table}.{col}: invalid unsigned integer')
                require(int(value) <= maximum, f'{table}.{col}: unsigned integer out of range')
            if table == 'BATTLE':
                require(bool(re.fullmatch(r'\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\.\d{3}', row['Battle_time'])),
                        'BATTLE.Battle_time: expected YYYY-MM-DD HH:MM:SS.mmm')
                try:
                    datetime.strptime(row['Battle_time'], '%Y-%m-%d %H:%M:%S.%f')
                    value = Decimal(row['elixir_Leaked'])
                except (ValueError, InvalidOperation) as exc:
                    raise ValueError(f'BATTLE:{number}: invalid timestamp or decimal') from exc
                require(bool(re.fullmatch(r'\d{1,6}\.\d{2}', row['elixir_Leaked'])),
                        'BATTLE.elixir_Leaked: expected nonnegative DECIMAL(8,2)')
                require(Decimal('0') <= value <= Decimal('999999.99'), 'BATTLE.elixir_Leaked out of range')
        messages.append(f'{table}: {len(rows)} rows; columns, keys, values and lengths valid')
    card_names = [row['Card_name'].casefold() for row in fixtures['CARD']]
    require(len(card_names) == len(set(card_names)), 'CARD.Card_name must be unique')
    messages.append('CARD.Card_name: no case-insensitive duplicate fixture names')
    for child, fk, parent, pk in FOREIGN_KEYS:
        parent_keys = {row[pk] for row in fixtures[parent]}
        for row in fixtures[child]:
            if row[fk] == '' and (child, fk) in NULLABLE:
                continue
            require(row[fk] in parent_keys, f'{child}.{fk}: orphan reference {row[fk]!r}')
        messages.append(f'{child}.{fk} -> {parent}.{pk}: no orphan references')
    return messages


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--directory', type=Path, default=DATABASE_DIR)
    args = parser.parse_args()
    try:
        data = load_fixtures(args.directory)
        for message in validate(data):
            print('PASS', message)
        print(f"PASS {sum(len(rows) for rows in data.values())} synthetic rows validated offline")
        print('This does not execute SQL or verify MySQL runtime behavior.')
        return 0
    except (OSError, UnicodeError, csv.Error, ValueError) as exc:
        print(f'FAIL {exc}', file=sys.stderr)
        return 1


if __name__ == '__main__':
    raise SystemExit(main())
