"""Settings exclusivos del lanzador de auditoría; nunca leen el .env real."""
import os
from pathlib import Path

if os.environ.get('SASPEL_SQL_AUDIT') != 'isolated-cluster':
    raise RuntimeError('Usar tests/run_sql_audit.py para crear el clúster aislado.')
if os.environ.get('PYTHON_DOTENV_DISABLED') != '1':
    raise RuntimeError('La auditoría requiere deshabilitar la carga de .env.')
if (os.environ.get('POSTGRES_DB') != 'saspel_sql_audit'
        or os.environ.get('POSTGRES_USER') != 'saspel_audit'
        or os.environ.get('POSTGRES_HOST') != '127.0.0.1'
        or not 49152 <= int(os.environ.get('POSTGRES_PORT', '0')) <= 65535
        or not Path(os.environ.get('SASPEL_AUDIT_CLUSTER', ''), 'PG_VERSION').is_file()):
    raise RuntimeError('Configuración de aislamiento inválida.')

from config.settings import *  # noqa: F403,E402

DEBUG = False
TEST_RUNNER = 'tests.sql_audit_runner.AuditRunner'
ALLOWED_HOSTS = ['testserver', 'localhost', '127.0.0.1']
DATABASES['default']['TEST'] = {'NAME': 'test_saspel_sql_audit'}  # noqa: F405
# Cachés privadas del proceso; conserva el limitador de login habilitado.
CACHES = {
    alias: {'BACKEND': 'django.core.cache.backends.locmem.LocMemCache',
            'LOCATION': 'sql-audit-' + alias}
    for alias in ('default', 'login_attempts')
}
