#!/usr/bin/env python3
"""Verify a freshly seeded MySQL database. Every mutation test is rolled back."""
from __future__ import annotations
import argparse
from datetime import datetime, timezone
import json
from pathlib import Path
import re
import sys
from mysql_support import DatabaseError, MySQL, add_connection_args, connect
from validate_data import MANIFEST, NULLABLE, PRIMARY_KEYS, load_fixtures, validate

TEMP_FIXTURE = """
INSERT INTO CLAN VALUES ('#ISSUE2CLAN', 'Temporary test clan', 0);
INSERT INTO PLAYER VALUES
 ('#ISSUE2A', 'Temporary player A', '#ISSUE2CLAN', 1, 'Test Arena'),
 ('#ISSUE2B', 'Temporary player B', NULL, 2, 'Test Arena');
INSERT INTO CARD VALUES (9999999, 'Temporary issue 2 card', 'Test', 1, 0);
INSERT INTO BATTLE VALUES
 ('#ISSUE2A','2026-01-01 00:00:00.125',1.25,'Test Arena','Test','#ISSUE2B'),
 ('#ISSUE2B','2026-01-01 00:00:00.125',0.00,'Test Arena','Test','#ISSUE2A');
INSERT INTO PLAYER_TO_CARD VALUES ('#ISSUE2A',9999999),('#ISSUE2B',9999999);
"""


class Suite:
    def __init__(self, db: MySQL):
        self.db = db
        self.results: list[dict[str, str]] = []

    def record(self, name: str, ok: bool, detail: str = '') -> None:
        self.results.append({'test': name, 'status': 'PASS' if ok else 'FAIL', 'detail': detail})
        print(('PASS ' if ok else 'FAIL ') + name)
        if not ok:
            raise DatabaseError(name + ': ' + detail)

    def equals(self, name: str, sql: str, expected: str, *, transaction: bool = False) -> None:
        if transaction:
            sql = 'START TRANSACTION;\n' + TEMP_FIXTURE + sql + '\nROLLBACK;'
        actual = self.db.query('USE clash_royale;\n' + sql)
        self.record(name, actual == expected, '' if actual == expected else f'expected {expected!r}, got {actual!r}')

    def rejects(self, name: str, statement: str, error_code: int) -> None:
        result = self.db.execute('USE clash_royale; START TRANSACTION;\n' + statement + '\nROLLBACK;', allow_error=True)
        actual = re.search(r'ERROR (\d+)', result.stderr)
        ok = result.returncode != 0 and actual is not None and int(actual.group(1)) == error_code
        self.record(name, ok, '' if ok else 'Unexpected result: ' + result.stderr.strip())

    def compare_fixtures(self, suffix: str = '') -> None:
        fixtures = load_fixtures()
        validate(fixtures)
        for table, spec in MANIFEST['tables'].items():
            columns = spec['columns']
            actual_text = self.db.query(f"USE clash_royale; SELECT {', '.join(columns)} FROM {table};")
            actual = sorted(tuple(line.split('\t')) for line in actual_text.splitlines())
            expected = sorted(tuple('NULL' if row[col] == '' and (table,col) in NULLABLE else row[col]
                                    for col in columns) for row in fixtures[table])
            self.record(table + ' exact CSV readback' + suffix, actual == expected,
                        '' if actual == expected else f'Expected {len(expected)} exact rows, got {len(actual)}; run on untouched demo fixtures only')

    def run(self) -> None:
        self.equals('exactly five base tables', "SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA='clash_royale' AND TABLE_TYPE='BASE TABLE';", '5')
        self.equals('all tables use InnoDB (rollback safety)', "SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA='clash_royale' AND ENGINE='InnoDB';", '5')
        # Stop before running mutation tests unless this is the exact supplied dataset.
        self.compare_fixtures()
        pks = self.db.query("SELECT TABLE_NAME,COLUMN_NAME FROM information_schema.KEY_COLUMN_USAGE WHERE CONSTRAINT_SCHEMA='clash_royale' AND CONSTRAINT_NAME='PRIMARY' ORDER BY TABLE_NAME,ORDINAL_POSITION;")
        actual_pks: dict[str,list[str]] = {}
        for row in pks.splitlines():
            table,column = row.split('\t')
            actual_pks.setdefault(table.upper(),[]).append(column)
        self.record('all five primary keys match submitted schema', actual_pks == {t:list(v) for t,v in PRIMARY_KEYS.items()})
        self.equals('CARD.Card_name has a unique index', "SELECT COUNT(DISTINCT INDEX_NAME) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA='clash_royale' AND UPPER(TABLE_NAME)='CARD' AND COLUMN_NAME='Card_name' AND NON_UNIQUE=0;", '1')
        fk_text = self.db.query("SELECT CONSTRAINT_NAME,UPDATE_RULE,DELETE_RULE FROM information_schema.REFERENTIAL_CONSTRAINTS WHERE CONSTRAINT_SCHEMA='clash_royale' ORDER BY CONSTRAINT_NAME;")
        expected_fks = [
            'fk_battle_opponent\tCASCADE\tSET NULL', 'fk_battle_player\tCASCADE\tCASCADE',
            'fk_player_clan\tCASCADE\tSET NULL', 'fk_player_to_card_card\tCASCADE\tCASCADE',
            'fk_player_to_card_player\tCASCADE\tCASCADE']
        self.record('five foreign keys and their actions match taskC.pdf', fk_text.splitlines() == expected_fks)
        self.equals('BATTLE timestamp retains milliseconds', "SELECT DATETIME_PRECISION FROM information_schema.COLUMNS WHERE TABLE_SCHEMA='clash_royale' AND UPPER(TABLE_NAME)='BATTLE' AND COLUMN_NAME='Battle_time';", '3')
        self.equals('all 20 players survive the clan LEFT JOIN', 'SELECT COUNT(*) FROM PLAYER LEFT JOIN CLAN ON PLAYER.Clan_tag=CLAN.Clan_tag;', '20')
        self.equals('three players can have no clan', 'SELECT COUNT(*) FROM PLAYER WHERE Clan_tag IS NULL;', '3')
        self.equals('one clan has no players', 'SELECT COUNT(*) FROM CLAN WHERE NOT EXISTS (SELECT 1 FROM PLAYER WHERE PLAYER.Clan_tag=CLAN.Clan_tag);', '1')
        self.equals('five players can have no cards', 'SELECT COUNT(*) FROM PLAYER WHERE NOT EXISTS (SELECT 1 FROM PLAYER_TO_CARD WHERE PLAYER_TO_CARD.Player_tag=PLAYER.Player_tag);', '5')
        self.equals('player names are not incorrectly unique', "SELECT COUNT(*) FROM PLAYER WHERE Player_name='KnightRider';", '2')
        self.equals('unknown opponents remain NULL', 'SELECT COUNT(*) FROM BATTLE WHERE Opponent_tag IS NULL;', '5')
        self.equals('player-card JOIN returns 120 ownership rows', 'SELECT COUNT(*) FROM PLAYER_TO_CARD JOIN PLAYER ON PLAYER_TO_CARD.Player_tag=PLAYER.Player_tag JOIN CARD ON PLAYER_TO_CARD.Card_id=CARD.Card_id;', '120')
        invalid = [
            ('reject duplicate player tag', "INSERT INTO PLAYER VALUES ('#P001','Duplicate',NULL,1,'Test');",1062),
            ('reject duplicate card name', "INSERT INTO CARD VALUES (9999998,'Knight','Common',3,0);",1062),
            ('reject missing clan reference', "INSERT INTO PLAYER VALUES ('#BAD','Bad','#MISSING',1,'Test');",1452),
            ('reject missing battle owner', "INSERT INTO BATTLE VALUES ('#MISSING','2026-01-01 00:00:00',0,'Test','Test',NULL);",1452),
            ('reject missing battle opponent', "INSERT INTO BATTLE VALUES ('#P001','2026-01-01 00:00:00',0,'Test','Test','#MISSING');",1452),
            ('reject missing card owner', "INSERT INTO PLAYER_TO_CARD VALUES ('#MISSING',1001);",1452),
            ('reject missing card reference', "INSERT INTO PLAYER_TO_CARD VALUES ('#P001',9999998);",1452),
            ('reject NULL player name', "INSERT INTO PLAYER VALUES ('#BAD',NULL,NULL,1,'Test');",1048),
            ('reject NULL primary key', "INSERT INTO PLAYER VALUES (NULL,'Bad',NULL,1,'Test');",1048),
            ('reject negative clan score', "INSERT INTO CLAN VALUES ('#BAD','Bad',-1);",1264),
            ('reject negative collection level', "INSERT INTO PLAYER VALUES ('#BAD','Bad',NULL,-1,'Test');",1264),
            ('reject negative elixir cost', "INSERT INTO CARD VALUES (9999998,'Bad','Test',-1,0);",1264),
            ('reject negative evolution level', "INSERT INTO CARD VALUES (9999998,'Bad','Test',1,-1);",1264),
            ('reject negative leaked elixir via CHECK', "INSERT INTO BATTLE VALUES ('#P001','2026-01-01 00:00:00',-0.01,'Test','Test',NULL);",3819),
            ('reject duplicate battle composite key', 'INSERT INTO BATTLE SELECT * FROM BATTLE LIMIT 1;',1062),
            ('reject duplicate ownership composite key', 'INSERT INTO PLAYER_TO_CARD SELECT * FROM PLAYER_TO_CARD LIMIT 1;',1062),
        ]
        for name,sql,code in invalid:
            self.rejects(name,sql,code)
        self.equals('deleting clan clears membership without deleting player', "DELETE FROM CLAN WHERE Clan_tag='#ISSUE2CLAN'; SELECT COUNT(*) FROM PLAYER WHERE Player_tag='#ISSUE2A' AND Clan_tag IS NULL;",'1',transaction=True)
        self.equals('deleting player cascades owned battles and cards, preserves opponent history', """
DELETE FROM PLAYER WHERE Player_tag='#ISSUE2A';
SELECT (SELECT COUNT(*) FROM BATTLE WHERE Player_tag='#ISSUE2A'),
       (SELECT COUNT(*) FROM PLAYER_TO_CARD WHERE Player_tag='#ISSUE2A'),
       (SELECT COUNT(*) FROM BATTLE WHERE Player_tag='#ISSUE2B' AND Opponent_tag IS NULL);
""",'0\t0\t1',transaction=True)
        self.equals('deleting opponent clears Opponent_tag', "DELETE FROM PLAYER WHERE Player_tag='#ISSUE2B'; SELECT COUNT(*) FROM BATTLE WHERE Player_tag='#ISSUE2A' AND Opponent_tag IS NULL;",'1',transaction=True)
        self.equals('deleting card cascades ownership only', "DELETE FROM CARD WHERE Card_id=9999999; SELECT (SELECT COUNT(*) FROM PLAYER_TO_CARD WHERE Card_id=9999999),(SELECT COUNT(*) FROM PLAYER WHERE Player_tag IN ('#ISSUE2A','#ISSUE2B'));",'0\t2',transaction=True)
        self.equals('updating clan tag cascades to player', "UPDATE CLAN SET Clan_tag='#ISSUE2CLANNEW' WHERE Clan_tag='#ISSUE2CLAN'; SELECT Clan_tag FROM PLAYER WHERE Player_tag='#ISSUE2A';",'#ISSUE2CLANNEW',transaction=True)
        self.equals('updating player tag cascades all three references', """
UPDATE PLAYER SET Player_tag='#ISSUE2ANEW' WHERE Player_tag='#ISSUE2A';
SELECT (SELECT COUNT(*) FROM BATTLE WHERE Player_tag='#ISSUE2ANEW'),
       (SELECT COUNT(*) FROM BATTLE WHERE Opponent_tag='#ISSUE2ANEW'),
       (SELECT COUNT(*) FROM PLAYER_TO_CARD WHERE Player_tag='#ISSUE2ANEW');
""",'1\t1\t1',transaction=True)
        self.equals('updating card ID cascades to ownership', 'UPDATE CARD SET Card_id=9999998 WHERE Card_id=9999999; SELECT COUNT(*) FROM PLAYER_TO_CARD WHERE Card_id=9999998;', '2',transaction=True)
        self.compare_fixtures(' after rollback tests')


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    add_connection_args(parser)
    parser.add_argument('--report', type=Path, help='Optional JSON evidence file; does not include credentials')
    args = parser.parse_args()
    suite = None
    report = {'checked_at_utc':datetime.now(timezone.utc).isoformat(), 'database':'clash_royale',
              'runtime_status':'NOT_RUN', 'tests':[]}
    result = 1
    try:
        with connect(args) as db:
            report['mysql_version'] = db.require_supported_version()
            print('MySQL version:', report['mysql_version'])
            suite = Suite(db)
            suite.run()
            report['runtime_status'] = 'PASS'
            result = 0
            print(f'PASS {len(suite.results)} live MySQL checks; original fixtures unchanged')
    except (DatabaseError, ValueError, OSError, EOFError) as exc:
        report['runtime_status'] = 'FAIL' if suite else 'NOT_RUN'
        report['error'] = str(exc)
        print(f'FAIL {exc}',file=sys.stderr)
    finally:
        if suite:
            report['tests'] = suite.results
        if args.report:
            args.report.parent.mkdir(parents=True,exist_ok=True)
            args.report.write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    return result


if __name__ == '__main__':
    raise SystemExit(main())
