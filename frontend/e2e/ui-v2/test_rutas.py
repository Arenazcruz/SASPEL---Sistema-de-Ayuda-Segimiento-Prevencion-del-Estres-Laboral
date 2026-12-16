"""Matriz UI contra la compilación de Angular y el PostgreSQL temporal de run_isolated."""
import json
import os
import secrets
import subprocess
from http.server import ThreadingHTTPServer
from pathlib import Path
from unittest.mock import patch

from django.core.management import call_command
from django.test import LiveServerTestCase
from src.infrastructure.persistence.django import models as m
from tests.frontend_temporal import frontend_temporal


class Recorridos(LiveServerTestCase):
    def test_matriz(self):
        self.assertEqual(os.environ.get('SASPEL_ISOLATED'), '1')
        clave = secrets.token_urlsafe(18) + 'Ad8!'
        with patch.dict(os.environ, {'SASPEL_DEMO_PASSWORD': clave}):
            call_command('seed_demo')

        worker = m.Usuario.objects.get(email='demo.trab@saspel.com')
        admin = m.Usuario.objects.get(email='demo.admin@saspel.com')
        cargo = m.CargoInstitucional.objects.first()
        m.EventoAuditoria.objects.bulk_create([
            m.EventoAuditoria(actor=admin, entidad='cargoinstitucional', entidad_id=cargo.pk,
                              accion='CREAR' if i < 5 else 'ACTUALIZAR', estado='CORRECTO')
            for i in range(55)
        ])
        ids = {
            'admin': str(admin.pk),
            'worker': str(worker.pk),
            'seg': str(m.Seguimiento.objects.filter(trabajador=worker).first().pk),
            'area': str(m.AreaInstitucional.objects.first().pk),
            'instrumento': str(m.InstrumentoPsicologico.objects.filter(activo=True).first().pk),
            'resultado': str(m.ResultadoInstrumento.objects.filter(aplicacion__asignacion__trabajador=worker).first().pk),
            'asignacion': str(m.AsignacionInstrumento.objects.filter(trabajador=worker).first().pk),
        }
        suite = Path(__file__).resolve().parent
        repo = suite.parents[2]
        env = dict(os.environ, VISUAL_API=self.live_server_url, VISUAL_PWD=clave,
                   VISUAL_FIXTURE=json.dumps(ids))
        env.setdefault('SASPEL_UI_EVIDENCE', str(repo / '.cache' / 'ux-v2'))
        env.setdefault('VISUAL_RUN', 'entrega')
        env.pop('SASPEL_FRONTEND_URL', None)
        # La matriz abre Angular en paralelo a las cargas de módulos dinámicos del navegador.
        with patch.object(ThreadingHTTPServer, 'request_queue_size', 128), frontend_temporal(repo, env):
            matriz = subprocess.run(['node', str(suite / 'rutas.cjs')], env=env, timeout=900)
            mcp = subprocess.run(['node', str(suite / 'mcp.mjs')], env=env, timeout=300)
        self.assertEqual((matriz.returncode, mcp.returncode), (0, 0))
