"""Shared MySQL CLI runner. Python standard library only; passwords never enter Git or arguments."""
from __future__ import annotations
import argparse
import contextlib
import getpass
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
from typing import Iterator
from validate_data import DATABASE_DIR


class DatabaseError(RuntimeError):
    pass


def add_connection_args(parser: argparse.ArgumentParser) -> None:
    parser.add_argument('--mysql', default='mysql', help='mysql client executable or its full path')
    parser.add_argument('--host', default='127.0.0.1')
    parser.add_argument('--port', type=int, default=3306)
    parser.add_argument('--user', default='root')
    parser.add_argument('--socket', default=None, help='Optional local Unix socket instead of TCP')
    parser.add_argument('--password-env', default=None, help='Read password from this environment variable instead of prompting')
    parser.add_argument('--docker', action='store_true', help='Use database/compose.yaml and its db container; no host MySQL client needed')


def config_quote(value: str) -> str:
    if '\n' in value or '\r' in value or '\0' in value:
        raise DatabaseError('Connection settings must not contain line breaks or NUL characters')
    return '"' + value.replace('\\', '\\\\').replace('"', '\\"') + '"'


class MySQL:
    def __init__(self, command: list[str], *, local_infile: bool = False):
        self.command = command
        self.local_infile = local_infile

    def execute(self, sql: str, *, allow_error: bool = False) -> subprocess.CompletedProcess[str]:
        prefix = "SET SESSION sql_mode = 'STRICT_ALL_TABLES,NO_ZERO_DATE,NO_ZERO_IN_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';\nSET SESSION foreign_key_checks = 1;\n"
        cmd = self.command + ['--batch', '--raw', '--skip-column-names', '--default-character-set=utf8mb4',
                              '--show-warnings', '--local-infile=' + ('1' if self.local_infile else '0')]
        try:
            result = subprocess.run(cmd, input=prefix + sql, text=True, encoding='utf-8',
                                    cwd=DATABASE_DIR, capture_output=True, timeout=90, check=False)
        except (OSError, subprocess.TimeoutExpired) as exc:
            raise DatabaseError(f'Unable to execute MySQL client: {exc}') from exc
        if not allow_error and result.returncode:
            raise DatabaseError(result.stderr.strip() or result.stdout.strip() or 'MySQL command failed')
        if not allow_error and re.search(r'(?m)^Warning(?:\s|\t|\s*\()', result.stdout):
            raise DatabaseError('MySQL reported warnings; inspect before accepting this load:\n' + result.stdout)
        return result

    def query(self, sql: str) -> str:
        return self.execute(sql).stdout.strip()

    def require_supported_version(self) -> str:
        version = self.query('SELECT VERSION();')
        match = re.match(r'(\d+)\.(\d+)\.(\d+)', version)
        if 'mariadb' in version.lower() or not match or tuple(map(int, match.groups())) < (8, 0, 16):
            raise DatabaseError(f'Need Oracle MySQL 8.0.16+ (8.4 LTS recommended); connected server reports {version!r}')
        return version


@contextlib.contextmanager
def connect(args: argparse.Namespace, *, local_infile: bool = False) -> Iterator[MySQL]:
    if args.docker:
        if not shutil.which('docker'):
            raise DatabaseError('Docker is not installed or not on PATH')
        if local_infile:
            raise DatabaseError('The Docker setup uses seed.sql; CSV loading is for native MySQL')
        # Expansion happens inside the container, not in user-supplied shell text.
        command = ['docker', 'compose', '-f', str(DATABASE_DIR / 'compose.yaml'),
                   '--env-file', str(DATABASE_DIR / '.env'), 'exec', '-T', 'db',
                   'sh', '-c', 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql -u root "$@"', 'mysql']
        yield MySQL(command)
        return
    if not 1 <= args.port <= 65535:
        raise DatabaseError('Port must be between 1 and 65535')
    executable = shutil.which(args.mysql)
    if not executable:
        raise DatabaseError('MySQL client not found. Install it or supply --mysql with the full executable path.')
    if args.password_env:
        if args.password_env not in os.environ:
            raise DatabaseError(f'Environment variable {args.password_env} is not set')
        password = os.environ[args.password_env]
    else:
        password = getpass.getpass(f'MySQL password for {args.user}: ')
    lines = ['[client]', 'user=' + config_quote(args.user), 'password=' + config_quote(password)]
    if args.socket:
        lines += ['protocol=SOCKET', 'socket=' + config_quote(args.socket)]
    else:
        lines += ['protocol=TCP', 'host=' + config_quote(args.host), f'port={args.port}']
    fd, filename = tempfile.mkstemp(prefix='clash-issue2-', suffix='.cnf')
    try:
        if os.name != 'nt':
            os.chmod(filename, 0o600)
        with os.fdopen(fd, 'w', encoding='utf-8') as stream:
            stream.write('\n'.join(lines) + '\n')
        yield MySQL([executable, '--defaults-extra-file=' + filename], local_infile=local_infile)
    finally:
        Path(filename).unlink(missing_ok=True)
