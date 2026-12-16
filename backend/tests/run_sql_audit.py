"""Ejecuta Django tests con PostgreSQL efímero, sin acceder a SASPEL2.

Desde la raíz: .venv\\Scripts\\python.exe backend\\tests\\run_sql_audit.py
Etiquetas opcionales: tests.test_auth_api tests.test_sql_injection
Binarios opcionales: SASPEL_AUDIT_PG_BIN (directorio de PostgreSQL).
"""
import os
from pathlib import Path
import secrets
import socket
import subprocess
import sys
import tempfile


def main():
    backend = Path(__file__).resolve().parents[1]
    pg_bin = Path(os.environ.get('SASPEL_AUDIT_PG_BIN', r'C:\Program Files\PostgreSQL\18\bin'))
    suffix = '.exe' if os.name == 'nt' else ''
    initdb, pg_ctl = (pg_bin / (name + suffix) for name in ('initdb', 'pg_ctl'))
    if not all(path.is_file() for path in (initdb, pg_ctl)):
        raise SystemExit('No hay binarios PostgreSQL; no se intentará usar la BD habitual.')
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        port = sock.getsockname()[1]
    if port < 49152:
        raise SystemExit('Puerto fuera del rango aislado; reintentar.')
    env = os.environ.copy()
    # No heredar destinos, servicios ni opciones PostgreSQL del entorno habitual.
    for key in list(env):
        if key.startswith(('PG', 'POSTGRES_', 'DJANGO_', 'SASPEL_LOGIN_')):
            env.pop(key)
    password = secrets.token_urlsafe(32)
    with tempfile.TemporaryDirectory(prefix='saspel-sql-audit-') as tmp:
        root = Path(tmp)
        data, pwfile = root / 'cluster', root / 'password.txt'
        pwfile.write_text(password, encoding='utf-8')
        env.update({
            'PYTHON_DOTENV_DISABLED': '1', 'SASPEL_SQL_AUDIT': 'isolated-cluster',
            'SASPEL_AUDIT_CLUSTER': str(data),
            'DJANGO_SETTINGS_MODULE': 'tests.sql_audit_settings',
            'DJANGO_SECRET_KEY': secrets.token_urlsafe(64), 'DJANGO_DEBUG': 'False',
            'POSTGRES_DB': 'saspel_sql_audit', 'POSTGRES_USER': 'saspel_audit',
            'POSTGRES_PASSWORD': password, 'POSTGRES_HOST': '127.0.0.1',
            'POSTGRES_PORT': str(port), 'PYTHONIOENCODING': 'utf-8',
            'SASPEL_BROWSER_TEST': '0',
        })
        def command(args):
            # En Windows los procesos PostgreSQL pueden heredar pipes y mantener
            # communicate() esperando EOF; un archivo no bloquea al lanzador.
            with (root / 'commands.log').open('a', encoding='utf-8') as log:
                return subprocess.run([str(x) for x in args], env=env, check=True,
                                      stdout=log, stderr=log, text=True, timeout=60)
        command([initdb, '-D', data, '-U', 'saspel_audit', '-A', 'scram-sha-256',
                 '--pwfile', pwfile, '--encoding=UTF8', '--locale=C'])
        pwfile.unlink()
        started = False
        try:
            command([pg_ctl, '-D', data, '-l', root / 'postgres.log', '-w',
                     '-o', f'-p {port} -h 127.0.0.1', 'start'])
            started = True
            import psycopg
            with psycopg.connect(host='127.0.0.1', port=port, user='saspel_audit',
                                 password=password, dbname='postgres', autocommit=True) as conn:
                with conn.cursor() as cursor:
                    cursor.execute('SHOW data_directory')
                    if Path(cursor.fetchone()[0]).resolve() != data.resolve():
                        raise RuntimeError('El servidor no es el clúster temporal.')
                    cursor.execute('CREATE DATABASE saspel_sql_audit')
            print('Clúster PostgreSQL temporal verificado; SCRAM; solo loopback; .env deshabilitado.', flush=True)
            labels = sys.argv[1:] or ['tests.test_sql_injection']
            result = subprocess.run([sys.executable, 'manage.py', 'test', *labels,
                                     '--noinput', '--verbosity=2'], cwd=backend, env=env)
            return result.returncode
        finally:
            if started or (data / 'postmaster.pid').exists():
                command([pg_ctl, '-D', data, '-m', 'fast', '-w', 'stop'])
                print('Clúster temporal detenido; archivos temporales se eliminan al salir.', flush=True)


if __name__ == '__main__':
    raise SystemExit(main())
