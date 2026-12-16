"""SQLi por HTTP/ORM con fixtures ficticios; ejecutar con run_sql_audit.py.

No hay SQL destructivo, esperas de servidor ni autenticación simulada.
Los subTests son variantes de una prueba, no pruebas independientes de Django.
"""
import ast
from datetime import timedelta
from contextlib import contextmanager
from pathlib import Path
import re
from urllib.parse import quote
from uuid import uuid4

from django.apps import apps
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core.cache import caches
from django.db import connection
from django.test import TestCase, SimpleTestCase
from django.utils import timezone
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import AccessToken

from src.infrastructure.persistence.django.models import (
    AplicacionInstrumento, AsignacionInstrumento, AsignacionProfesional,
    InstrumentoPsicologico, PerfilUsuario, ResultadoInstrumento, Seguimiento,
    EscalaRespuesta, PreguntaInstrumento, OpcionRespuesta, RangoInterpretacion,
)
from tests.sql_audit_runner import route_inventory

PAYLOADS = (
    "'", '"', "' OR '1'='1", "' OR 1=1 --", "admin' --", '1 OR 1=1',
    "' AND '1'='2", "' UNION SELECT NULL --", "'; SELECT 1; --",
    "' OR TRUE --", "' OR FALSE --", "'::text || 'audit", "$$' OR TRUE$$",
    "'/**/OR/**/TRUE--", '%27%20OR%201%3D1--', '%2527', '\\', '%', '_',
)


class SqlSurfaceStaticTests(SimpleTestCase):
    def test_no_manual_sql_execution_sinks_in_application(self):
        root = Path(__file__).resolve().parents[1] / 'src'
        hits = []
        for path in root.rglob('*.py'):
            tree = ast.parse(path.read_text(encoding='utf-8-sig'))
            for node in ast.walk(tree):
                if isinstance(node, ast.Call):
                    name = (node.func.attr if isinstance(node.func, ast.Attribute)
                            else node.func.id if isinstance(node.func, ast.Name) else '')
                    if name in {'raw', 'RawSQL', 'extra', 'cursor', 'executemany', 'executescript', 'RunSQL'}:
                        hits.append(f'{path.relative_to(root)}:{node.lineno}:{name}')
        self.assertEqual(hits, [], 'Revisar manualmente los sinks nuevos; no todos implican SQLi.')


class SqlInjectionHttpTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        def person(name, role):
            user = get_user_model().objects.create_user(
                username=name + '@saspel.com', email=name + '@saspel.com', first_name=name)
            user.groups.add(Group.objects.get(name=role))
            PerfilUsuario.objects.create(usuario=user, codigo_empleado=name)
            return user
        cls.worker = person('auditworker', 'TRABAJADOR')
        cls.other = person('auditother', 'TRABAJADOR')
        cls.unassigned = person('auditunassigned', 'TRABAJADOR')
        cls.psychologist = person('auditpsy', 'PSICOLOGO')
        cls.foreign = person('auditforeign', 'PSICOLOGO')
        cls.admin = person('auditadmin', 'ADMIN')
        cls.superadmin = person('auditsuper', 'SUPERADMIN')
        cls.worker.set_password('Audit-only-password-2026!')
        cls.worker.save(update_fields=['password'])
        cls.link = AsignacionProfesional.objects.create(trabajador=cls.worker, psicologo=cls.psychologist)
        AsignacionProfesional.objects.create(trabajador=cls.other, psicologo=cls.foreign)
        cls.instrument = InstrumentoPsicologico.objects.create(codigo='AUDIT', nombre='Audit instrument')
        cls.scale = EscalaRespuesta.objects.create(nombre='Audit scale')
        cls.question = PreguntaInstrumento.objects.create(instrumento=cls.instrument, texto='Audit question',
                                                         orden=1, tipo_respuesta='TEXTO')
        OpcionRespuesta.objects.create(escala=cls.scale, etiqueta='Audit option', valor=1, orden=1)
        RangoInterpretacion.objects.create(instrumento=cls.instrument, nombre='Audit range', orden=1,
                                          puntaje_minimo=0, puntaje_maximo=10)
        def result(worker):
            assignment = AsignacionInstrumento.objects.create(
                trabajador=worker, instrumento=cls.instrument, origen='SISTEMA', estado='COMPLETADA')
            app = AplicacionInstrumento.objects.create(asignacion=assignment, estado='FINALIZADA',
                                                       fecha_finalizacion=timezone.now())
            return ResultadoInstrumento.objects.create(aplicacion=app, puntaje_total=7, fecha_calculo=timezone.now())
        cls.own_result, cls.foreign_result = result(cls.worker), result(cls.other)
        cls.followup = Seguimiento.objects.create(
            trabajador=cls.worker, profesional=cls.psychologist, motivo='Audit', categoria='Audit',
            observacion='FICTICIO PROPIO', estado='Audit status', evolucion='Audit', plan_accion='Audit')
        Seguimiento.objects.create(
            trabajador=cls.other, profesional=cls.foreign, motivo='Audit', categoria='Audit',
            observacion='FICTICIO AJENO', estado='Audit status', evolucion='Audit', plan_accion='Audit')

    def setUp(self):
        self.client = APIClient()
        caches['login_attempts'].clear()
        self.addCleanup(caches['login_attempts'].clear)

    def auth(self, user):
        self.client.credentials(HTTP_AUTHORIZATION='Bearer ' + str(AccessToken.for_user(user)))

    def snapshot(self):
        # Todas las tablas de la aplicación y membresías, no solo cantidades.
        models = list(apps.get_app_config('api').get_models())
        models += [Group, get_user_model().groups.through]
        return {model._meta.label: list(model.objects.order_by('pk').values()) for model in models}

    def clean_response(self, response, expected):
        self.assertIn(response.status_code, (expected,) if isinstance(expected, int) else expected,
                      response.content[:300])
        body = response.content.decode('utf-8', errors='replace').lower()
        for marker in ('traceback (most recent call', 'psycopg.', 'syntax error at',
                       'django.db.utils', 'sqlstate', 'pg_catalog', 'information_schema'):
            self.assertNotIn(marker, body)

    @contextmanager
    def captured(self):
        calls = []
        def observe(execute, sql, params, many, context):
            calls.append((sql, params))
            return execute(sql, params, many, context)
        with connection.execute_wrapper(observe):
            yield calls

    def test_login_payloads_do_not_authenticate_or_mutate(self):
        before = self.snapshot()
        for payload in PAYLOADS[:14]:
            for field in ('email', 'password'):
                with self.subTest(payload=payload, field=field):
                    caches['login_attempts'].clear()  # Independencia; no desactiva el limitador.
                    data = {'email': self.worker.email, 'password': 'Audit-only-password-2026!', field: payload}
                    response = self.client.post('/api/auth/login/', data, format='json')
                    self.clean_response(response, (400, 401))
                    self.assertNotIn('access', response.json())
        self.assertEqual(before, self.snapshot())

    def test_valid_login_control_and_apostrophe_email_are_parameterized(self):
        response = self.client.post('/api/auth/login/', {
            'email': self.worker.email, 'password': 'Audit-only-password-2026!'}, format='json')
        self.clean_response(response, 200)
        self.assertIn('access', response.json())
        email = "o'connor@saspel.com"
        with self.captured() as calls:
            response = self.client.post('/api/auth/login/', {'email': email, 'password': 'invalid'}, format='json')
        self.clean_response(response, 401)
        self.assertTrue(any(email in str(params).lower() for _, params in calls))
        self.assertTrue(all(email not in sql.lower() for sql, _ in calls))

    def test_search_payloads_are_bound_parameters_and_do_not_expand_results(self):
        self.auth(self.superadmin)
        before = self.snapshot()
        for path, control in (
            ('/api/superadmin/users/', 'auditworker'),
            ('/api/superadmin/instruments/', 'Audit'),
            ('/api/superadmin/assignments/', 'auditworker'),
            ('/api/superadmin/assignments/unassigned-workers/', 'auditunassigned'),
            ('/api/superadmin/scales/', 'scale'),
            (f'/api/superadmin/instruments/{self.instrument.pk}/questions/', 'question'),
            (f'/api/superadmin/instruments/{self.instrument.pk}/ranges/', 'range'),
            (f'/api/superadmin/scales/{self.scale.pk}/options/', 'option'),
        ):
            # Controles positivos en todas las superficies de búsqueda.
            valid = self.client.get(path, {'search': control})
            self.clean_response(valid, 200)
            self.assertGreater(valid.json()['count'], 0)
            for payload in PAYLOADS:
                with self.subTest(path=path, payload=payload), self.captured() as calls:
                    response = self.client.get(path, {'search': payload})
                    self.clean_response(response, 200)
                    self.assertEqual(response.json()['count'], 0)
                    # LIKE escape transforma %, _ y \\, pero el texto viaja en params.
                    self.assertTrue(any(params and any(isinstance(p, str) and p.startswith('%')
                                                       for p in params) for _, params in calls))
                    if len(payload) > 3:
                        self.assertTrue(all(payload not in sql for sql, _ in calls))
        self.assertEqual(before, self.snapshot())

    def test_read_attacks_leave_every_application_table_unchanged(self):
        self.auth(self.superadmin)
        before = self.snapshot()
        for payload in PAYLOADS:
            for path in ('/api/superadmin/users/', '/api/superadmin/instruments/', '/api/superadmin/assignments/'):
                self.clean_response(self.client.get(path, {'search': payload}), 200)
        self.assertEqual(before, self.snapshot())

    def test_numeric_uuid_boolean_and_role_filters_reject_payloads(self):
        self.auth(self.superadmin)
        cases = [('/api/superadmin/users/', field) for field in ('page', 'area', 'cargo', 'active', 'role')]
        cases += [('/api/superadmin/assignments/', field) for field in ('page', 'trabajador_id', 'psicologo_id', 'estado')]
        cases += [('/api/reportes/citas/', field) for field in ('pagina', 'area', 'desde', 'hasta', 'estado', 'formato')]
        cases += [('/api/notificaciones/', 'pendientes')]
        before = self.snapshot()
        for path, field in cases:
            for payload in PAYLOADS[:14]:
                with self.subTest(path=path, field=field, payload=payload):
                    self.clean_response(self.client.get(path, {field: payload}), 400)
        self.assertEqual(before, self.snapshot())

    def test_ordering_identifiers_are_ignored_or_rejected(self):
        self.auth(self.superadmin)
        for path in ('/api/superadmin/users/', '/api/superadmin/instruments/', '/api/superadmin/scales/'):
            baseline = self.client.get(path).json()
            for key in ('ordering', 'order_by', 'sort', 'column'):
                response = self.client.get(path, {key: 'email; SELECT 1; --'})
                self.clean_response(response, 200)
                self.assertEqual(response.json(), baseline)
        for path in ('/api/reportes/citas/', '/api/superadmin/assignments/'):
            self.clean_response(self.client.get(path, {'ordering': "' OR TRUE --"}), 400)

    def test_url_encoding_uuid_and_report_type(self):
        self.auth(self.superadmin)
        for payload in PAYLOADS[:16]:
            encoded = quote(payload, safe='')
            self.clean_response(self.client.get('/api/superadmin/users/' + encoded + '/'), 404)
            self.clean_response(self.client.get('/api/reportes/' + encoded + '/'), 404 if '/' in payload else 400)
        for encoded in ('%27%20OR%201%3D1%20--', '%2527%2520OR%25201%253D1%2520--'):
            response = self.client.get('/api/superadmin/users/?search=' + encoded)
            self.clean_response(response, 200)
            self.assertEqual(response.json()['count'], 0)

    def test_signed_jwt_with_injected_user_id_is_rejected(self):
        for payload in PAYLOADS[:14]:
            token = AccessToken.for_user(self.worker)
            token['user_id'] = payload
            self.client.credentials(HTTP_AUTHORIZATION='Bearer ' + str(token))
            self.clean_response(self.client.get('/api/auth/me/'), 401)

    def test_refresh_payloads_rejected(self):
        for payload in PAYLOADS:
            self.clean_response(self.client.post('/api/auth/refresh/', {'refresh': payload}, format='json'), 401)

    def test_all_api_routes_require_jwt_except_declared_public_routes(self):
        public = {'/api/', '/api/health/', '/api/auth/login/', '/api/auth/refresh/'}
        before = self.snapshot()
        for row in route_inventory():
            if not row['route'].startswith('/api/') or row['route'] in public:
                continue
            path = re.sub(r'<uuid:\w+>', str(uuid4()), row['route'])
            path = path.replace('<str:tipo>', 'citas').replace('<str:accion>', 'confirmar')
            for method in row['methods']:
                for token in ('', "Bearer ' OR 1=1 --"):
                    with self.subTest(route=row['route'], method=method, token=bool(token)):
                        self.client.credentials(**({'HTTP_AUTHORIZATION': token} if token else {}))
                        response = getattr(self.client, method.lower())(path, {}, format='json')
                        self.clean_response(response, 401)
        self.assertEqual(before, self.snapshot())

    def test_worker_cannot_escalate_to_administration_or_professional(self):
        self.auth(self.worker)
        for path in ('/api/superadmin/users/', '/api/superadmin/assignments/',
                     '/api/superadmin/instruments/', '/api/reportes/usuarios/',
                     '/api/psicologo/trabajadores/'):
            self.clean_response(self.client.get(path), 403)
            expected = 400 if path.startswith('/api/reportes/') else 403
            self.clean_response(self.client.get(path, {'search': "' OR TRUE --"}), expected)

    def test_results_and_clinical_history_stay_scoped_with_foreign_ids(self):
        before = self.snapshot()
        self.auth(self.worker)
        response = self.client.get('/api/trabajador/resultados/', {'trabajador_id': str(self.other.pk), 'search': "' OR TRUE --"})
        self.clean_response(response, 200)
        self.assertEqual([r['id'] for r in response.json()], [str(self.own_result.pk)])
        self.clean_response(self.client.get(f'/api/trabajador/resultados/{self.foreign_result.pk}/'), 404)
        self.auth(self.psychologist)
        for suffix in ('resultados', 'seguimiento', 'animo', 'factores'):
            own = self.client.get(f'/api/psicologo/trabajadores/{self.worker.pk}/{suffix}/')
            self.clean_response(own, 200)
            foreign = self.client.get(f'/api/psicologo/trabajadores/{self.other.pk}/{suffix}/', {'search': "' OR TRUE --"})
            self.clean_response(foreign, 404)
            self.assertNotIn('FICTICIO AJENO', foreign.content.decode())
        self.clean_response(self.client.get(f'/api/psicologo/resultados/{self.foreign_result.pk}/'), 404)
        self.assertEqual(before, self.snapshot())

    def test_second_order_followup_stored_and_filtered_literally(self):
        self.auth(self.psychologist)
        before_other = list(Seguimiento.objects.filter(trabajador=self.other).values())
        for payload in PAYLOADS[:14]:
            with self.subTest(payload=payload):
                url = f'/api/psicologo/trabajadores/{self.worker.pk}/seguimiento/'
                data = dict(motivo='Audit', categoria='Audit', observacion=payload,
                            estado=payload, evolucion='Audit', plan_accion='Audit')
                with self.captured() as calls:
                    created = self.client.post(url, data, format='json')
                self.clean_response(created, 201)
                row = Seguimiento.objects.get(pk=created.json()['id'])
                self.assertEqual(row.observacion, payload)
                self.assertEqual(row.estado, payload)
                with self.captured() as calls:
                    report = self.client.get('/api/reportes/seguimiento/', {'estado': row.estado})
                self.clean_response(report, 200)
                self.assertEqual(report.json()['total'], 1)
                self.assertEqual(report.json()['filas'][0][0], self.worker.email)
                self.assertTrue(any(params and payload in params for _, params in calls))
                if len(payload) > 3:
                    self.assertTrue(all(payload not in sql for sql, _ in calls))
                self.assertNotIn(self.other.email, report.content.decode())
        self.assertEqual(before_other, list(Seguimiento.objects.filter(trabajador=self.other).values()))

    def test_true_false_pairs_have_identical_query_structure_and_scope(self):
        self.auth(self.psychologist)
        observations = []
        for value in ("' OR TRUE --", "' OR FALSE --"):
            with self.captured() as calls:
                response = self.client.get('/api/reportes/seguimiento/', {'estado': value})
            self.clean_response(response, 200)
            self.assertEqual(response.json()['total'], 0)
            observations.append([sql for sql, _ in calls if sql.lstrip().upper().startswith('SELECT')])
        self.assertEqual(*observations)

    def test_report_admin_receives_only_aggregate_and_foreign_professional_none(self):
        self.auth(self.admin)
        response = self.client.get('/api/reportes/seguimiento/')
        self.clean_response(response, 200)
        self.assertTrue(response.json()['agregado'])
        self.assertNotIn(self.worker.email, response.content.decode())
        self.assertNotIn('FICTICIO', response.content.decode())
        self.auth(self.psychologist)
        response = self.client.get('/api/reportes/seguimiento/')
        self.assertEqual(response.json()['total'], 1)
        self.assertNotIn(self.other.email, response.content.decode())
        self.link.estado = 'REASIGNADA'; self.link.save(update_fields=['estado'])
        self.assertEqual(self.client.get('/api/reportes/seguimiento/').json()['total'], 0)

    def test_json_numeric_and_uuid_fields_reject_sql_before_mutation(self):
        self.auth(self.superadmin)
        before = self.snapshot()
        for payload in PAYLOADS[:14]:
            self.clean_response(self.client.post('/api/superadmin/assignments/', {
                'trabajador_id': payload, 'psicologo_id': str(self.psychologist.pk)}, format='json'), 400)
            self.clean_response(self.client.post(f'/api/superadmin/instruments/{self.instrument.pk}/questions/', {
                'texto': 'Audit', 'orden': payload, 'tipo_respuesta': 'TEXTO'}, format='json'), 400)
            self.clean_response(self.client.patch(f'/api/superadmin/users/{self.worker.pk}/', {
                'area_id': payload}, format='json'), 400)
        self.assertEqual(before, self.snapshot())

    def test_catalog_and_instrument_text_round_trips_without_sql_execution(self):
        self.auth(self.superadmin)
        before_users = self.snapshot()['api.Usuario']
        for index, payload in enumerate(PAYLOADS[:14]):
            for kind in ('areas', 'cargos'):
                base = f'/api/superadmin/{kind}/'
                response = self.client.post(base, {'nombre': 'Audit ' + payload, 'descripcion': payload}, format='json')
                self.clean_response(response, 201)
                detail = self.client.get(base + response.json()['id'] + '/')
                self.clean_response(detail, 200)
                self.assertEqual(detail.json()['descripcion'], payload)
            response = self.client.post('/api/superadmin/instruments/', {
                'codigo': f'SQLI-{index}', 'nombre': 'Audit ' + payload,
                'descripcion': payload, 'instrucciones': payload}, format='json')
            self.clean_response(response, 201)
            detail = self.client.get('/api/superadmin/instruments/' + response.json()['id'] + '/')
            self.clean_response(detail, 200)
            self.assertEqual(detail.json()['instrucciones'], payload)
        self.assertEqual(before_users, self.snapshot()['api.Usuario'])

    def test_mood_and_factors_store_text_and_preserve_worker_isolation(self):
        from src.infrastructure.persistence.django.models import EstadoAnimo, FactorPsicosocial, TipoFactorPsicosocial
        factor_type = TipoFactorPsicosocial.objects.create(nombre='Audit factor')
        self.auth(self.worker)
        for payload in PAYLOADS[:14]:
            self.clean_response(self.client.post('/api/trabajador/animo/', {
                'estado': payload, 'intensidad': 'Audit', 'comentario': payload}, format='json'), 201)
            self.clean_response(self.client.post('/api/trabajador/factores/', {
                'tipo_id': str(factor_type.pk), 'nivel': payload, 'descripcion': payload}, format='json'), 201)
            self.assertTrue(EstadoAnimo.objects.filter(trabajador=self.worker, comentario=payload).exists())
            self.assertTrue(FactorPsicosocial.objects.filter(trabajador=self.worker, descripcion=payload).exists())
        self.auth(self.other)
        for path in ('/api/trabajador/animo/', '/api/trabajador/factores/'):
            baseline = self.client.get(path)
            self.clean_response(baseline, 200)
            injected = self.client.get(path, {'trabajador_id': str(self.worker.pk), 'search': "' OR TRUE --"})
            self.clean_response(injected, 200)
            self.assertEqual(injected.json(), baseline.json())
        self.assertFalse(EstadoAnimo.objects.filter(trabajador=self.other).exists())
        self.assertFalse(FactorPsicosocial.objects.filter(trabajador=self.other).exists())

    def test_availability_citas_and_notes_payloads_and_ownership(self):
        from src.infrastructure.persistence.django.models import Cita, DisponibilidadPsicologo, NotaCita
        start = (timezone.localtime() + timedelta(days=2)).replace(hour=10, minute=0, second=0, microsecond=0)
        end = start + timedelta(hours=1)
        self.auth(self.psychologist)
        self.clean_response(self.client.post('/api/psicologo/disponibilidad/', {
            'dia_semana': start.weekday(), 'hora_inicio': '08:00', 'hora_fin': '18:00'}, format='json'), 201)
        before = self.snapshot()
        for payload in PAYLOADS[:14]:
            self.clean_response(self.client.post('/api/psicologo/disponibilidad/', {
                'dia_semana': payload, 'hora_inicio': '08:00', 'hora_fin': '18:00'}, format='json'), 400)
        self.assertEqual(before, self.snapshot())
        block = DisponibilidadPsicologo.objects.get(psicologo=self.psychologist)
        self.auth(self.foreign)
        self.clean_response(self.client.post(f'/api/psicologo/disponibilidad/{block.pk}/desactivar/', {}, format='json'), 404)
        self.auth(self.worker)
        payload = "'; SELECT 1; --"
        response = self.client.post('/api/citas/', {'fecha_inicio': start.isoformat(), 'fecha_fin': end.isoformat(),
                                                   'motivo': payload}, format='json')
        self.clean_response(response, 201)
        self.assertEqual(Cita.objects.get(pk=response.json()['id']).motivo, payload)
        self.auth(self.other)
        self.clean_response(self.client.post('/api/citas/' + response.json()['id'] + '/cancelar/',
                                             {'motivo': payload}, format='json'), 404)
        completed = Cita.objects.create(trabajador=self.worker, psicologo=self.psychologist, solicitada_por=self.worker,
                                       fecha_inicio=timezone.now()-timedelta(hours=2), fecha_fin=timezone.now()-timedelta(hours=1),
                                       estado='COMPLETADA', motivo='Audit')
        self.auth(self.psychologist)
        url = f'/api/citas/{completed.pk}/notas/'
        for payload in PAYLOADS[:14]:
            response = self.client.post(url, {'observacion': payload}, format='json')
            self.clean_response(response, 201)
            self.assertEqual(NotaCita.objects.get(pk=response.json()['id']).observacion, payload)
        self.auth(self.foreign)
        self.clean_response(self.client.get(url, {'search': "' OR TRUE --"}), 404)

    def test_evaluation_text_numeric_uuid_and_foreign_assignment(self):
        from src.infrastructure.persistence.django.models import RespuestaPregunta
        # Usuario ficticio pasa a rol de onboarding mediante fixtures; el endpoint
        # conserva todos sus permisos y usa un JWT firmado normal.
        self.unassigned.groups.set([Group.objects.get(name='NUEVO_TRABAJADOR')])
        instrument = InstrumentoPsicologico.objects.create(codigo='SQLI-INITIAL', nombre='Audit initial', es_inicial=True)
        text_question = PreguntaInstrumento.objects.create(instrumento=instrument, texto='Audit', orden=1, tipo_respuesta='TEXTO')
        number_question = PreguntaInstrumento.objects.create(instrumento=instrument, texto='Audit number', orden=2, tipo_respuesta='NUMERO')
        assignment = AsignacionInstrumento.objects.create(trabajador=self.unassigned, instrumento=instrument, origen='SISTEMA')
        url = f'/api/nuevo-trabajador/evaluaciones/{assignment.pk}/'
        self.auth(self.unassigned)
        self.clean_response(self.client.post(url + 'iniciar/', {}, format='json'), 200)
        for payload in PAYLOADS[:14]:
            response = self.client.post(url + 'respuestas/', {'respuestas': [
                {'pregunta_id': str(text_question.pk), 'valor_texto': payload}]}, format='json')
            self.clean_response(response, 200)
            self.assertEqual(RespuestaPregunta.objects.get(pregunta=text_question).valor_texto, payload)
            before = self.snapshot()
            for answer in ({'pregunta_id': str(number_question.pk), 'valor_numerico': payload},
                           {'pregunta_id': payload, 'valor_texto': 'Audit'}):
                self.clean_response(self.client.post(url + 'respuestas/', {'respuestas': [answer]}, format='json'), 400)
            self.assertEqual(before, self.snapshot())
        self.clean_response(self.client.post(url + 'respuestas/', {'respuestas': [
            {'pregunta_id': str(number_question.pk), 'valor_numerico': '7'}]}, format='json'), 200)
        self.other.groups.set([Group.objects.get(name='NUEVO_TRABAJADOR')])
        self.auth(self.other)
        self.clean_response(self.client.get(url), 404)
        self.clean_response(self.client.post(url + 'respuestas/', {'respuestas': [
            {'pregunta_id': str(text_question.pk), 'valor_texto': "' OR TRUE --"}]}, format='json'), 404)

    def test_public_health_and_root_do_not_query_database(self):
        for path in ('/api/', '/api/health/'):
            with self.assertNumQueries(0):
                response = self.client.get(path, {'search': "' UNION SELECT NULL --"})
            self.clean_response(response, 200)

    def test_role_claim_cannot_override_current_database_membership(self):
        token = AccessToken.for_user(self.worker)
        token['role'] = 'SUPERADMIN'
        token['is_superuser'] = True
        self.client.credentials(HTTP_AUTHORIZATION='Bearer ' + str(token))
        self.clean_response(self.client.get('/api/superadmin/users/'), 403)
        self.clean_response(self.client.get('/api/psicologo/trabajadores/'), 403)

    def test_django_admin_search_uses_session_csrf_and_literal_queries(self):
        self.superadmin.is_staff = True
        self.superadmin.is_superuser = True
        self.superadmin.set_password('Audit-only-admin-password-2026!')
        self.superadmin.save()
        client = APIClient(enforce_csrf_checks=True)
        self.clean_response(client.get('/admin/login/'), 200)
        response = client.post('/admin/login/', {
            'username': self.superadmin.username, 'password': 'Audit-only-admin-password-2026!',
            'csrfmiddlewaretoken': client.cookies['csrftoken'].value, 'next': '/admin/'})
        self.clean_response(response, 302)
        path = '/admin/api/usuario/'
        self.clean_response(client.get(path), 200)
        before = self.snapshot()
        valid = client.get(path, {'q': 'auditworker'})
        self.clean_response(valid, 200)
        self.assertEqual(valid.context['cl'].result_count, 1)
        for payload in ("' OR 1=1 --", "' AND 1=2 --", "' UNION SELECT NULL --", "'; SELECT 1; --"):
            response = client.get(path, {'q': payload})
            self.clean_response(response, 200)
            self.assertEqual(response.context['cl'].result_count, 0)
        self.assertEqual(before, self.snapshot())
