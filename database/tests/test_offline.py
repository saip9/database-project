"""Offline fixture/generator tests. These are NOT substitutes for test_mysql.py."""
from __future__ import annotations
import copy
import csv
from pathlib import Path
import re
import shutil
import sqlite3
import sys
import tempfile
import unittest

SCRIPTS = Path(__file__).resolve().parents[1] / 'scripts'
sys.path.insert(0, str(SCRIPTS))
from generate_seed import render_seed, sql_string
from mysql_support import config_quote, DatabaseError
from validate_data import DATABASE_DIR, MANIFEST, load_fixtures, validate


class FixtureTests(unittest.TestCase):
    def setUp(self):
        self.fixtures = load_fixtures()

    def rejects(self, table, row, column, value):
        data = copy.deepcopy(self.fixtures)
        data[table][row][column] = value
        with self.assertRaises(ValueError):
            validate(data)

    def test_valid_fixtures(self):
        self.assertEqual(len(validate(self.fixtures)), 11)
        self.assertEqual(sum(map(len, self.fixtures.values())), 202)

    def test_duplicate_primary_key(self):
        self.rejects('PLAYER', 1, 'Player_tag', '#P001')

    def test_duplicate_card_name(self):
        self.rejects('CARD', 1, 'Card_name', 'knight')

    def test_missing_clan(self):
        self.rejects('PLAYER', 0, 'Clan_tag', '#DOESNOTEXIST')

    def test_missing_battle_owner(self):
        self.rejects('BATTLE', 0, 'Player_tag', '#DOESNOTEXIST')

    def test_missing_opponent(self):
        self.rejects('BATTLE', 0, 'Opponent_tag', '#DOESNOTEXIST')

    def test_missing_card_owner(self):
        self.rejects('PLAYER_TO_CARD', 0, 'Player_tag', '#DOESNOTEXIST')

    def test_missing_card(self):
        self.rejects('PLAYER_TO_CARD', 0, 'Card_id', '9999998')

    def test_negative_unsigned_integer(self):
        self.rejects('CLAN', 0, 'Clan_score', '-1')

    def test_out_of_range_tinyint(self):
        self.rejects('CARD', 0, 'Elixir_cost', '256')

    def test_non_integer(self):
        self.rejects('PLAYER', 0, 'Collection_level', '1.5')

    def test_invalid_date(self):
        self.rejects('BATTLE', 0, 'Battle_time', '2026-02-30 12:00:00.000')

    def test_missing_timestamp_milliseconds(self):
        self.rejects('BATTLE', 0, 'Battle_time', '2026-11-20 12:00:00')

    def test_negative_decimal(self):
        self.rejects('BATTLE', 0, 'elixir_Leaked', '-0.01')

    def test_decimal_overflow(self):
        self.rejects('BATTLE', 0, 'elixir_Leaked', '1000000.00')

    def test_empty_required_fixture_field(self):
        self.rejects('PLAYER', 0, 'Player_name', '')

    def test_overlong_tag(self):
        self.rejects('PLAYER', 0, 'Player_tag', 'x' * 21)

    def test_duplicate_composite_key(self):
        data = copy.deepcopy(self.fixtures)
        data['PLAYER_TO_CARD'][1] = data['PLAYER_TO_CARD'][0].copy()
        with self.assertRaises(ValueError): validate(data)

    def test_empty_nullable_foreign_keys(self):
        data = copy.deepcopy(self.fixtures)
        data['PLAYER'][0]['Clan_tag'] = ''
        data['BATTLE'][0]['Opponent_tag'] = ''
        validate(data)

    def test_player_names_can_repeat(self):
        data = copy.deepcopy(self.fixtures)
        data['PLAYER'][1]['Player_name'] = data['PLAYER'][0]['Player_name']
        validate(data)

    def test_column_mismatch(self):
        data = copy.deepcopy(self.fixtures)
        data['PLAYER'][0]['invented_column'] = 'bad'
        with self.assertRaises(ValueError): validate(data)

    def test_embedded_control_character(self):
        self.rejects('PLAYER', 0, 'Player_name', 'bad\tvalue')

    def test_csv_line_endings_guard(self):
        with tempfile.TemporaryDirectory() as temp:
            base = Path(temp)
            shutil.copytree(DATABASE_DIR/'data', base/'data')
            path = base/'data'/'clan.csv'
            path.write_bytes(path.read_bytes().replace(b'\n', b'\r\n'))
            with self.assertRaises(ValueError): load_fixtures(base)

    def test_csv_header_guard(self):
        with tempfile.TemporaryDirectory() as temp:
            base = Path(temp)
            shutil.copytree(DATABASE_DIR/'data', base/'data')
            path = base/'data'/'clan.csv'
            path.write_text(path.read_text().replace('Clan_tag,Clan_name', 'Clan_name,Clan_tag', 1))
            with self.assertRaises(ValueError): load_fixtures(base)


class GeneratorTests(unittest.TestCase):
    def test_generated_seed_matches_checked_in_file(self):
        self.assertEqual(render_seed(), (DATABASE_DIR/'seed.sql').read_text(encoding='utf-8'))

    def test_apostrophe_escape(self):
        self.assertEqual(sql_string("O'Brien"), "'O''Brien'")

    def test_double_quote_preserved(self):
        self.assertEqual(sql_string('Archer "Ace"'), "'Archer \"Ace\"'")

    def test_backslash_uses_hex(self):
        self.assertEqual(sql_string('a\\b'), "CONVERT(X'615c62' USING utf8mb4)")

    def test_no_destructive_seed_statements(self):
        sql = re.sub(r'(?m)^--.*$', '', render_seed())
        self.assertNotRegex(sql, r'(?i)\b(?:DROP|TRUNCATE|DELETE|REPLACE)\s')
        self.assertNotIn('INSERT IGNORE', sql)

    def test_mysql_option_file_escaping(self):
        self.assertEqual(config_quote('a"b\\c'), '"a\\"b\\\\c"')
        with self.assertRaises(DatabaseError): config_quote('password\nuser=someone')

    def test_insert_literals_roundtrip_using_sqlite_only(self):
        # This checks portable INSERT quoting with an independent SQL parser.
        # It does NOT establish MySQL compatibility, UNSIGNED enforcement,
        # MySQL collation behavior, or LOAD DATA correctness.
        connection = sqlite3.connect(':memory:')
        try:
            connection.execute('PRAGMA foreign_keys=ON')
            ddl = (DATABASE_DIR/'create.sql').read_text(encoding='utf-8')
            ddl = re.sub(r'CREATE DATABASE[^;]*;', '', ddl)
            ddl = re.sub(r'USE clash_royale;', '', ddl)
            ddl = ddl.replace('ENGINE = InnoDB', '')
            connection.executescript(ddl)
            seed = render_seed().replace('SET NAMES utf8mb4;', '').replace('USE clash_royale;', '')
            seed = seed.replace('START TRANSACTION;', 'BEGIN TRANSACTION;')
            connection.executescript(seed)
            for table, spec in MANIFEST['tables'].items():
                self.assertEqual(connection.execute(f'SELECT COUNT(*) FROM {table}').fetchone()[0], spec['expected_rows'])
            for tag, name in [('#P008',"O'Brien"),('#P009','Rey Niño'),('#P010','Scout, Jr.'),('#P011','Archer "Ace"')]:
                self.assertEqual(connection.execute('SELECT Player_name FROM PLAYER WHERE Player_tag=?',(tag,)).fetchone()[0], name)
            self.assertEqual(connection.execute('PRAGMA foreign_key_check').fetchall(), [])
        finally:
            connection.close()


if __name__ == '__main__':
    unittest.main(verbosity=2)
