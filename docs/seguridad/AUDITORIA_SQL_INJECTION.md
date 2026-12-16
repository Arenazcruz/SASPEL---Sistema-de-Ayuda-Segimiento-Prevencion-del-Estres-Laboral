# Auditoría de SQL Injection — SASPEL

Fecha: 19 de octubre de 2026, America/La_Paz. Revisión local auditada: `4acb223b7e9cbf04d83490fe93a30e3496d05b40`.

## 1. Resumen ejecutivo

**No se confirmó ninguna vulnerabilidad de inyección SQL en el código y los escenarios ejecutados.** Tampoco se confirmó evasión de login, JWT, permisos de administración o acceso clínico ajeno en las pruebas descritas. Esto no certifica la seguridad global ni del despliegue de SASPEL.

El código de aplicación consultado utiliza el ORM de Django. No se encontraron llamadas de SQL manual (`cursor`, `raw`, `RawSQL`, `extra`, `executemany`, `executescript`, `RunSQL`) en los 215 archivos Python de `backend/src`. Las coincidencias de `.execute()` corresponden a casos de uso, no a cursores. Se revisaron además las rutas/configuración, serializers, proveedores de autenticación, repositorios, permisos, modelos, migraciones y personalizaciones de Django Admin. La búsqueda complementaria en Angular no encontró acceso SQL directo.

Las capturas de ejecución confirmaron que las cargas enviadas a búsquedas y a filtros de seguimiento llegan como parámetros separados del texto SQL. Los pares booleanos verdadero/falso conservaron la estructura de las consultas SELECT y no ampliaron el alcance. Las escrituras sintéticas conservaron comillas y expresiones como texto.

Solo se añadieron pruebas, configuración/lanzadores exclusivos de auditoría y este informe con sus evidencias. No se implementaron correcciones, no se cambió código funcional, no se realizaron commits, merges ni push y no se enviaron datos a servicios externos. `gestion/` ya existía sin seguimiento y no fue modificada.

### Resumen cuantitativo

| Métrica | Resultado |
|---|---:|
| Patrones de ruta identificados en el resolvedor | 214 |
| Rutas de aplicación `/api/` | 83 |
| Rutas de Django Admin, incluidas utilidades y catch-all | 131 |
| Declaraciones de métodos de vistas API, sin HEAD/OPTIONS | 119 |
| Rutas API con solicitudes HTTP en la suite SQLi | 83/83 |
| Rutas API con JWT válido y respuesta distinta de 401 en la suite SQLi | 34 |
| Rutas API con JWT válido y respuesta 2xx en la suite SQLi | 26 |
| Rutas Admin probadas por la suite SQLi | 2/131 |
| Rutas registradas probadas entre ambas suites | 85/214 |
| Rutas API con alguna respuesta 2xx entre ambas suites | 83/83 |
| Pruebas nuevas contabilizadas por Django | 24 |
| Pruebas existentes contabilizadas por Django | 404 |
| Total contabilizado | 428 |
| Aprobadas / fallidas / errores / omitidas | 427 / 0 / 0 / 1 |
| Solicitudes HTTP observadas: SQLi / existentes | 1090 / 1559 |
| Vulnerabilidades confirmadas: críticas / altas / medias / bajas | 0 / 0 / 0 / 0 |
| Candidatos concretos de SQLi pendientes de confirmación | 0 |
| Ámbitos de riesgo/cobertura pendientes | 4 |

**Cómo interpretar estas cifras:** un endpoint es un patrón de ruta, no cada UUID ni cada método HTTP. `<str:tipo>` representa cinco tipos de reporte y `<str:accion>` varias acciones. Las declaraciones de métodos incluyen algunos manejadores que responden 405 según los argumentos; no equivalen a 119 operaciones útiles distintas. La función histórica `/api/` no declara métodos en una clase DRF y se cuenta como ruta, no en esa suma de métodos.

Los 428 casos incluyen una omisión: se ejecutaron efectivamente 427. Los bucles `subTest` y las solicitudes HTTP **no** se contabilizan como pruebas independientes de Django. Los 34 endpoints con respuesta distinta de 401 incluyen denegaciones 403, validaciones 400 y objetos ajenos 404: no todos alcanzaron consultas de negocio. Los 26 con 2xx tampoco representan cobertura de todos sus campos, métodos o estados. Los controles globales de JWT no acreditan resistencia SQLi de una operación autenticada.

Las evidencias también contienen `/functional-probe/`, una ruta temporal de la suite existente, y solicitudes sin resolver; se excluyen del total de 85 rutas registradas. El Admin aporta dos rutas concretas: `/admin/login/` y `/admin/api/usuario/`.

## 2. Alcance

Se revisaron autenticación/inicio de sesión, primer acceso y políticas, usuarios y perfiles, búsquedas/filtros, asignaciones profesionales, disponibilidad y citas, instrumentos y contenido, respuestas/resultados, historial/seguimiento, ánimo, factores, alertas, notificaciones, tableros, reportes y catálogos institucionales.

No se encontró un módulo de empresas o multitenencia en las rutas/modelos del backend. Los catálogos implementados son áreas, cargos y su relación. No se debe inferir aislamiento entre empresas a partir del aislamiento entre usuarios probado aquí.

Entradas trazadas: variables URL UUID y strings; query strings `search`, `page`, `role`, `active`, `activo`, `es_inicial`, `area`, `cargo`, `estado`, `trabajador_id`, `psicologo_id`, `desde`, `hasta`, `pagina`, `instrumento`, `formato`, `pendientes`; JSON validado por serializers; encabezado Authorization y claim `user_id`. En login, `REMOTE_ADDR` se usa para el presupuesto de intentos en caché y no para construir SQL; no se toma `X-Forwarded-For` como identidad de base de datos.

Se inspeccionaron las personalizaciones de Admin y su uso de `UserAdmin`/`ModelAdmin`; se probó dinámicamente su login con sesión y CSRF y la búsqueda de usuarios. Los restantes 129 patrones del Admin se inventariaron, pero no se probaron operación por operación. No se hizo una auditoría exhaustiva del código de Django, Angular ni dependencias de terceros.

## 3. Entorno y aislamiento

- Windows; Python del `.venv` ya instalado; Django 6.1, DRF 3.18.0, psycopg 3.3.4; PostgreSQL local 18.2.
- `backend/tests/run_sql_audit.py` crea un clúster con `initdb` en un directorio temporal nuevo, usuario ficticio `saspel_audit`, contraseña aleatoria y autenticación SCRAM-SHA-256. Solo escucha en `127.0.0.1`, en un puerto efímero del rango 49152–65535.
- Se verifica `SHOW data_directory` antes de crear la base sintética `saspel_sql_audit`. Django crea y destruye exclusivamente `test_saspel_sql_audit` dentro de ese clúster. Las migraciones y escrituras de fixtures se ejecutan allí.
- Se limpian del entorno heredado las variables PostgreSQL/Django que podrían redirigir conexiones. `PYTHON_DOTENV_DISABLED=1` impide cargar el `.env` del proyecto; todas las credenciales y claves JWT de las pruebas son temporales. No se leyó ni modificó `SASPEL2` y no se conectó a su servicio.
- `tests.sql_audit_settings` exige la marca del lanzador y el destino local de auditoría. Mantiene autenticación, permisos, validación y limitador de login; configura cachés locales privadas y `DEBUG=False`. No se instala ninguna dependencia. Las pruebas de navegador externas se mantienen desactivadas.
- La suite SQLi usa JWT firmados y hashes de contraseña normales. El test del Admin emplea `APIClient(enforce_csrf_checks=True)` y obtiene/envía el token CSRF en el login HTTP. La suite preexistente conserva sus propios overrides de fixtures, incluidos hashes MD5 en algunos tests; esos overrides no se trasladaron a la aplicación ni a la suite SQLi.
- Entre variantes de login se limpia únicamente la caché temporal para que los casos sean independientes; el limitador no se deshabilita. Su comportamiento continuo se verifica en la suite existente `test_login_attempts`.
- El usuario PostgreSQL temporal tiene privilegios de creación para permitir el runner. Este entorno no acredita que el rol de producción tenga privilegios mínimos.

Se empleó el cliente HTTP interno de Django, sin lanzar un servidor web público. Los cuerpos, tokens y contraseñas no se exportan a las evidencias JSON; se guardan patrones de ruta, métodos, estados y cantidades. No se ejecutaron cargas con DELETE/UPDATE, extracción de tablas, `pg_sleep`, temporizaciones de denegación de servicio ni escáneres contra una instancia existente. Las escrituras y borrados ordinarios de fixtures de la suite existente quedaron contenidos en la base descartable.

**Incidencia del entorno:** el primer lanzador quedó esperando el cierre de pipes heredados de PostgreSQL en Windows. Se detuvo ese clúster y se cambió la captura a archivo. Los lanzamientos posteriores se cerraron y limpiaron correctamente. La revisión automática bloqueó por política el borrado manual de `C:\Users\jgabr\AppData\Local\Temp\saspel-sql-audit-j2v_xm2v`; el directorio inicial permanece con el servidor detenido. No contiene datos reales de SASPEL. El archivo de contraseña en texto plano se había eliminado antes del arranque.

## 4. Endpoints y flujos revisados

| Superficie | Flujo revisado | Conclusión del diagnóstico |
|---|---|---|
| Login, me, refresh | Serializer → proveedor de autenticación → ORM / validación JWT | Correo parametrizado; contraseña verificada por hash; claims UUID validados |
| Primer acceso, políticas | Identidad de sesión → estado/aceptaciones del usuario | Consultas ORM; UUID tipados; pruebas de acceso existentes |
| Usuarios/perfiles | Filtros tipados → `DjangoAdministrationRepository.list_users` | `Q(...__icontains=valor)`; orden fijo; membresía SUPERADMIN requerida |
| Áreas/cargos | `kind` fijado en rutas → modelo conocido → ORM | El cliente no elige tabla/columna; texto se conserva literalmente |
| Asignaciones | UUID/estado/search → subconsultas de personas | Claves dinámicas provienen de una tupla fija; valores parametrizados |
| Instrumentos y contenido | Catálogo `CATALOGS` fijo → búsquedas y relaciones ORM | Nombres de campos controlados por servidor; ocho superficies de búsqueda probadas |
| Evaluaciones/respuestas | Identidad + UUID asignación → relación trabajador → valores tipados | Texto se guarda como texto; número/UUID maliciosos dan 400; asignación ajena da 404 |
| Resultados/historial | Rol vigente → propiedad o asignación profesional activa | Se mantienen filtros de propietario y denegación de identificadores ajenos |
| Citas/disponibilidad/notas | Rol + vínculo + propietario → fechas/horas/texto | Inyección numérica rechazada; motivos/notas literales; acceso ajeno denegado |
| Seguimiento, ánimo, factores | Identidad propia o vínculo profesional activo → ORM | Texto literal y aislamiento; prueba explícita de segundo orden en seguimiento |
| Alertas/notificaciones | Reglas autorizadas / destinatario y orígenes visibles | ORM, UUID y estados limitados; pruebas de roles/propiedad existentes |
| Dashboard | Identidad → agregados por rol | No acepta filtros arbitrarios; ORM y alcance definido por actor |
| Reportes JSON/CSV | Lista de tipos → filtros tipados → campos fijos y ORM | Columnas/orden no vienen del cliente; administración recibe seguimiento agregado |
| Admin | Sesión/CSRF → UserAdmin/ModelAdmin | Búsqueda de usuarios probada; administración privilegiada completa pendiente |

El inventario completo de 214 patrones está en ambos archivos `*_evidence.json`, sección `routes`. El anexo A enumera las 83 rutas API y sus resultados observados.

## 5. Pruebas realizadas

La constante `PAYLOADS` contiene 19 variantes: las nueve solicitadas (`'`, `"`, `' OR '1'='1`, `' OR 1=1 --`, `admin' --`, `1 OR 1=1`, `' AND '1'='2`, `' UNION SELECT NULL --`, `'; SELECT 1; --`), además de booleanos PostgreSQL TRUE/FALSE, cast `::text`, concatenación `||`, dollar quoting `$$`, comentarios `/**/`, codificación simple/doble, barra inversa y comodines `%`/`_`. No todas las variantes se envían a todos los parámetros; las matrices exactas están en el archivo de pruebas.

1. **Errores y autenticación:** ataques en correo y contraseña; login legítimo como control; dirección con apóstrofo; refresh inválido; tokens de acceso malformados y tokens de prueba firmados cuyo `user_id` contiene SQL. Sin emisión de tokens en intentos maliciosos y sin cambios de filas. Login correcto sí actualiza `last_login`, como corresponde.
2. **Búsquedas:** usuarios, instrumentos, asignaciones, trabajadores sin asignación, escalas, preguntas, rangos y opciones. Controles con resultados existentes; cargas sin coincidencias deben producir `count=0`. Se observan `sql` y `params` con `connection.execute_wrapper`; los ataques de varios caracteres no aparecen en el texto SQL y los patrones LIKE viajan en parámetros. `%`, `_` y `\` no amplían resultados.
3. **Validación:** paginación, fechas, UUID, booleanos, roles y estados en query string; UUID/número en JSON de usuarios, asignaciones, preguntas, disponibilidad y respuestas de evaluación. Se espera 400 antes de modificar datos.
4. **Identificadores/ordenamientos:** parámetros `ordering`, `order_by`, `sort`, `column`; los serializers estándar los ignoran conservando la respuesta y los estrictos devuelven 400. UUID malicioso en URL produce 404; tipo de reporte desconocido produce 400 o 404 si la ruta contiene separadores. Se prueban codificación simple y doble.
5. **Booleanos/UNION/sentencias apiladas:** cargas inocuas en login, búsquedas, filtros y campos de texto. TRUE/FALSE no alteran resultados ni la estructura SELECT. `UNION SELECT NULL` y `SELECT 1` permanecen datos. No se prueba extracción de tablas internas.
6. **Segundo orden:** se crea un seguimiento ficticio por HTTP con SQL en `estado`/`observacion`, se lee el valor persistido y se reutiliza como filtro de reporte. Devuelve exactamente su registro autorizado, parametriza el valor y no incluye al trabajador ajeno. También se comprueba persistencia literal en catálogos, instrumentos, ánimo, factores, notas, motivos de citas y respuestas de evaluación. Estos últimos son controles de persistencia/lectura; no prueban todas las futuras reutilizaciones de esos campos.
7. **Autorización:** todas las rutas API privadas y sus métodos declarados devuelven 401 sin token o con encabezado malicioso. Con JWT válido se prueban roles, resultados ajenos, historial clínico, notas, disponibilidad, citas, evaluaciones y reportes. Un claim `role=SUPERADMIN` firmado en el entorno de prueba no reemplaza la membresía real de la cuenta.
8. **Integridad y errores:** snapshots de valores completos de todos los modelos de la aplicación, grupos y membresías alrededor de matrices de lectura/rechazo; comprobación de filas ajenas durante escrituras autorizadas. Se rechazan en respuestas marcadores `psycopg.`, `django.db.utils`, `SQLSTATE`, traceback, `syntax error at`, `pg_catalog` e `information_schema`. No hubo respuestas 5xx en la suite SQLi final. Esta lista de marcadores no es una detección universal de divulgación.
9. **Regresión:** se ejecutaron todos los módulos `test_*.py` preexistentes, incluidos los tests de concurrencia, resultados, políticas, reportes, roles y validaciones. No se cambió ningún test existente para hacerlo pasar.

## 6. Vulnerabilidades confirmadas

**Ninguna confirmada.** No hay identificadores SQLI/IDOR/BOLA a los que asignar severidad, endpoint explotable o impacto demostrado. No se confunde una entrada rechazada, una búsqueda vacía, un 400 anterior al control de rol o la aceptación de comillas en texto libre con una vulnerabilidad.

No se observó información real expuesta: todos los usuarios/registros eran sintéticos. Si apareciera una futura falla de SQLi o de alcance, los activos potencialmente afectados serían datos personales/laborales, vínculos profesionales, citas, notas clínicas, respuestas, puntajes, interpretación de instrumentos y estados de ánimo. Este es un impacto hipotético de esas clases de fallo, **no una filtración detectada**.

## 7. Validaciones pendientes y límites

No hay un sink o una carga concreta de SQLi que haya quedado sin confirmar. Sí quedan cuatro ámbitos que requieren otras validaciones:

| ID | Pendiente | Motivo y acción propuesta |
|---|---|---|
| R-01 | Configuración efectiva del despliegue | No se inspeccionó producción ni su `.env`. Verificar por separado `DEBUG=False`, manejo de errores/logs, autenticación de proxy y privilegios mínimos del rol PostgreSQL. `backend/config/settings.py:41` permite configurar DEBUG; su valor real de producción se desconoce. |
| R-02 | Admin y permisos administrativos completos | 129/131 patrones Admin sin prueba dinámica específica. Revisar asignación de `is_staff`, `is_superuser` y permisos de modelos clínicos; los privilegios de Django Admin no equivalen automáticamente al rol funcional API. No se demostró bypass. |
| R-03 | Combinaciones y segundo orden no cubiertos | Solo 26/83 rutas API tuvieron 2xx con JWT en la suite SQLi; otras operaciones se cubrieron por autenticación y/o tests funcionales existentes. Faltan fuzzing más extenso, todos los estados de datos, colaciones, Unicode y todas las reutilizaciones posteriores. La prueba de navegador optativa quedó omitida. |
| R-04 | Objetos y servicios fuera del repositorio | El clúster se construyó con las migraciones del repositorio; no replica funciones, triggers, vistas, extensiones, tareas externas o diferencias de esquema/configuración de una instalación real. No se verificó aislamiento por empresa porque no existe ese módulo en el backend revisado. |

Estos son riesgos residuales y limitaciones de evidencia, no cuatro vulnerabilidades confirmadas ni cuatro candidatos SQLi explotables. Las rutas generadas por Django y la prueba AST tampoco sustituyen un análisis exhaustivo de flujo de datos o de dependencias.

## 8. Falsos positivos descartados

| Coincidencia | Archivo y línea | Por qué no demuestra SQLi |
|---|---|---|
| `.execute()` | `backend/src/infrastructure/api/rest/views/superadmin.py:87` y otras vistas | Invoca un caso de uso Python; no ejecuta SQL textual. |
| `Q(...__icontains=...)` | `backend/src/infrastructure/persistence/django/repositories/administration.py:120` | El SQL lo compila el ORM; la carga llega en parámetros. Se verificó también el escape LIKE. |
| `filter(**{name + '__icontains': ...})` | `backend/src/infrastructure/persistence/django/repositories/instrument_content.py:80` | `name` procede del diccionario constante `CATALOGS` definido en línea 18; el cliente solo aporta el valor. |
| `filter(**{fecha+'__date__'+lookup: ...})` | `backend/src/infrastructure/persistence/django/repositories/reportes.py:50` | Fecha y lookup proceden de ramas/tuplas internas; las fechas se validan y parametrizan. |
| `order_by(*fields)` / `order_by(fecha, 'pk')` | `backend/src/infrastructure/persistence/django/repositories/reportes.py:55` y `:57` | Campos definidos internamente según tipo de reporte permitido; sin columna controlada por usuario. |
| F-strings en rutas, eventos, nombres CSV y `__str__` | `backend/src/infrastructure/persistence/django/notificacion_events.py:9`; `backend/src/infrastructure/api/rest/views/reportes.py:36` | Construyen rutas/texto/eventos, no SQL. El tipo de reporte se valida antes de producir el CSV. |
| Cursores en tests existentes | `backend/tests/test_primer_acceso.py:276`; `backend/tests/test_uuid_audit.py:143` | Introspección/validación del esquema de prueba; no endpoints ni entradas HTTP hacia SQL manual. |
| Entrada SQL conservada en `TextField` | Seguimiento, notas, instrumentos, respuestas | La cadena se guarda literalmente; aceptarla es correcto si no se interpreta posteriormente como código. Segundo orden probado en seguimiento. |

La prueba AST alerta sobre la introducción futura de sinks; si falla, debe revisarse manualmente. Una nueva consulta parametrizada podría ser segura aunque active esa alarma. El análisis no detecta todas las formas de alias, reflexión o librerías externas.

## 9. Evidencias reproducibles

| Evidencia | Entrada/control | Esperado y observado | Referencia |
|---|---|---|---|
| E-01 Login | Correo o password con `' OR 1=1 --`; login válido separado | Ataque 400/401 sin tokens; control 200 | `test_login_payloads_do_not_authenticate_or_mutate`, `test_valid_login_control_and_apostrophe_email_are_parameterized` |
| E-02 Búsquedas | `search=' UNION SELECT NULL --`, controles existentes | 200 con `count=0`; controles con `count>0`; carga en params | `test_search_payloads_are_bound_parameters_and_do_not_expand_results` |
| E-03 UUID/números | `page=1 OR 1=1`; UUID con comillas | 400 en serializer o 404 en convertidor URL; sin mutación | `test_numeric_uuid_boolean_and_role_filters_reject_payloads`, `test_json_numeric_and_uuid_fields_reject_sql_before_mutation` |
| E-04 JWT | `Authorization: Bearer ' OR 1=1 --`; claim user_id malicioso | 401; claim de rol elevado no concede permisos (403) | `test_all_api_routes_require_jwt_except_declared_public_routes`, `test_signed_jwt_with_injected_user_id_is_rejected`, `test_role_claim_cannot_override_current_database_membership` |
| E-05 Alcance clínico | JWT A con UUID válido de resultado/trabajador B | Propios contienen solo resultado A; detalle ajeno 404 | `test_results_and_clinical_history_stay_scoped_with_foreign_ids` |
| E-06 Segundo orden | `estado="'; SELECT 1; --"` persistido y reutilizado | 201 al crear; 200, `total=1`, trabajador autorizado al filtrar; filas ajenas intactas | `test_second_order_followup_stored_and_filtered_literally` |
| E-07 Booleanos | `' OR TRUE --` frente a `' OR FALSE --` | Ambas respuestas 200 y `total=0`; mismas SELECT con parámetros distintos | `test_true_false_pairs_have_identical_query_structure_and_scope` |
| E-08 Admin | Login con CSRF y sesión; `q=' OR 1=1 --` | Login 302, listado 200, cero resultados maliciosos; control exacto con uno | `test_django_admin_search_uses_session_csrf_and_literal_queries` |
| E-09 Integridad | Matrices de lecturas/rechazos | Snapshots de valores completos idénticos | `test_read_attacks_leave_every_application_table_unchanged` y demás pruebas de snapshots |

Archivos de evidencia:

- `docs/seguridad/sql_audit_evidence.json`: resumen de 24 pruebas, inventario y 1090 solicitudes de la ejecución SQLi final.
- `docs/seguridad/sql_audit_test_run.txt`: salida final de Django, migraciones y cierre del clúster.
- `docs/seguridad/existing_suite_evidence.json`: resumen de 404 pruebas existentes e inventario/observaciones HTTP.
- `docs/seguridad/existing_suite_run.txt`: salida de regresión, incluida la omisión del test de navegador.

Los archivos reflejan las ejecuciones finales de cada suite, no la suma de las iteraciones de desarrollo. Antes de la ejecución final se ajustaron fixtures y expectativas del arnés: `fecha_calculo` obligatorio, nombres cambiantes de savepoints, rutas con barras codificadas, precedencia de validación 400 y creación de disponibilidad con 201. Ninguno de esos ajustes modificó código de SASPEL ni ocultó un hallazgo confirmado.

## 10. Recomendaciones priorizadas

1. **Primero, cerrar R-01 y R-02 en una revisión de despliegue/privilegios autorizada.** No hay un parche SQLi urgente respaldado por esta evidencia. Confirmar configuración de errores, rol PostgreSQL con privilegios mínimos y permisos clínicos de Django Admin antes de extrapolar resultados a producción.
2. Incorporar `run_sql_audit.py` a la verificación periódica en un entorno aislado. Mantener controles positivos, snapshots y pruebas de autorización junto a los ataques; un 401 general no demuestra seguridad de las consultas autenticadas.
3. Conservar ORM y consultas parametrizadas. Si se requiere SQL manual, pasar valores por parámetros del driver. Los nombres de tabla, columna y dirección de ordenamiento requieren listas permitidas; nunca interpolar texto del cliente en SQL.
4. Mantener `CATALOGS`, tipos de reporte y campos de ordenamiento como listas cerradas del servidor. Rechazar explícitamente parámetros desconocidos podría mejorar la consistencia entre serializers estrictos y estándar; su aceptación silenciosa actual no es SQLi.
5. Preservar controles de rol vigente, propietario y asignación profesional activa al ampliar filtros/reportes. Mantener la separación entre reportes agregados administrativos y contenido clínico.
6. Ampliar segundo orden a futuras exportaciones, tareas, integraciones y transformaciones; comprobar manejo genérico de excepciones sin detalles SQL en respuestas y sin secretos/contenido clínico en logs. No retirar apóstrofos ni bloquear palabras SQL como defensa principal: son texto válido en campos libres.

**Estas recomendaciones no se implementaron.** Cualquier corrección funcional debe revisarse en una fase posterior.

## 11. Pruebas automatizadas y reproducción

Archivos nuevos de pruebas/soporte:

- `backend/tests/test_sql_injection.py`: 24 tests de diagnóstico/regresión con subcasos; no requiere librerías nuevas.
- `backend/tests/run_sql_audit.py`: crea, verifica, arranca, detiene y descarta el clúster PostgreSQL propio.
- `backend/tests/sql_audit_settings.py`: configuración cerrada de aislamiento y cachés privadas.
- `backend/tests/sql_audit_runner.py`: contabiliza pruebas, rutas y respuestas sin guardar cuerpos/credenciales.

Desde `C:\Users\jgabr\Documents\SASPEL`, en PowerShell:

```powershell
$env:SASPEL_AUDIT_EVIDENCE = Join-Path (Get-Location) 'docs/seguridad/sql_audit_evidence.json'
.venv\Scripts\python.exe backend\tests\run_sql_audit.py
```

Para repetir únicamente la suite preexistente:

```powershell
$env:SASPEL_AUDIT_EVIDENCE = Join-Path (Get-Location) 'docs/seguridad/existing_suite_evidence.json'
$auditLabels = Get-ChildItem backend/tests -Filter 'test_*.py' |
    Where-Object { $_.BaseName -ne 'test_sql_injection' } |
    ForEach-Object { 'tests.' + $_.BaseName }
.venv\Scripts\python.exe backend\tests\run_sql_audit.py @auditLabels
```

El lanzador utiliza por defecto `C:\Program Files\PostgreSQL\18\bin`; puede indicarse otro directorio de binarios mediante `SASPEL_AUDIT_PG_BIN`. Si no están disponibles, aborta sin recurrir a la base habitual. No ejecutar esta auditoría usando settings habituales contra una instancia existente. La variable de evidencia escribe el resultado final en la ruta indicada; omitirla si no se desea reemplazar el archivo de evidencia.

| Suite final | Casos contabilizados | Aprobados | Fallidos/errores | Omitidos | Tiempo informado por Django |
|---|---:|---:|---:|---:|---:|
| SQLi nueva | 24 | 24 | 0 | 0 | 15,287 s |
| Existente | 404 | 403 | 0 | 1 | 28,189 s |

La prueba omitida es `UnifiedUsersBrowserTests.test_unified_table_modals_and_login`, optativa y dependiente de Angular/Playwright. Los tiempos excluyen preparación/arranque completo del clúster. No se observaron regresiones en la suite ejecutada; no se afirma equivalencia con un despliegue ni cobertura E2E del navegador.

## 12. Conclusión

La revisión estática y las pruebas controladas respaldan que los flujos evaluados parametrizan sus valores y mantienen los límites de autenticación/autorización ejercitados. No se identificó una ruta explotable de SQL Injection ni una filtración clínica en estos escenarios. La conclusión se limita a esta revisión del repositorio, los datos sintéticos y las configuraciones de prueba documentadas; los cuatro ámbitos pendientes deben revisarse antes de emitir una valoración global de seguridad.

## Anexo A. Inventario de API y cobertura observada

Se genera a partir de `sql_audit_evidence.json` y `existing_suite_evidence.json`. “JWT 2xx” significa al menos una respuesta exitosa con encabezado Authorization en la suite SQLi, no cobertura exhaustiva. Los códigos agregan distintos métodos y variantes; un 400/403/404 puede ser un resultado esperado. “Funcional 2xx” corresponde a la suite existente.

| Ruta API | Métodos declarados | HTTP SQLi | JWT 2xx SQLi | Funcional 2xx |
|---|---|---|---|---|
| `/api/reportes/<str:tipo>/` | GET | 200, 400, 401, 403 | Sí | Sí |
| `/api/dashboard/` | GET | 401 | No | Sí |
| `/api/notificaciones/` | GET | 400, 401 | No | Sí |
| `/api/notificaciones/<uuid:notificacion_id>/leer/` | POST | 401 | No | Sí |
| `/api/alertas/reglas/` | GET, POST | 401 | No | Sí |
| `/api/alertas/reglas/<uuid:regla_id>/desactivar/` | POST | 401 | No | Sí |
| `/api/alertas/` | GET | 401 | No | Sí |
| `/api/alertas/<uuid:alerta_id>/acciones/` | POST | 401 | No | Sí |
| `/api/trabajador/factores/` | GET, POST | 200, 201, 401 | Sí | Sí |
| `/api/psicologo/trabajadores/<uuid:trabajador_id>/factores/` | GET | 200, 401, 404 | Sí | Sí |
| `/api/catalogos/factores/` | GET, POST | 401 | No | Sí |
| `/api/catalogos/factores/<uuid:tipo_id>/` | PUT | 401 | No | Sí |
| `/api/trabajador/animo/` | GET, POST | 200, 201, 401 | Sí | Sí |
| `/api/psicologo/trabajadores/<uuid:trabajador_id>/animo/` | GET | 200, 401, 404 | Sí | Sí |
| `/api/psicologo/trabajadores/<uuid:trabajador_id>/seguimiento/` | GET, POST | 200, 201, 401, 404 | Sí | Sí |
| `/api/citas/<uuid:cita_id>/notas/` | GET, POST | 201, 401, 404 | Sí | Sí |
| `/api/citas/` | GET, POST | 201, 401 | Sí | Sí |
| `/api/citas/contexto/` | GET | 401 | No | Sí |
| `/api/citas/<uuid:cita_id>/<str:accion>/` | POST | 401, 404 | No | Sí |
| `/api/psicologo/disponibilidad/` | GET, POST | 201, 400, 401 | Sí | Sí |
| `/api/psicologo/disponibilidad/<uuid:bloque_id>/desactivar/` | POST | 401, 404 | No | Sí |
| `/api/trabajador/resultados/` | GET | 200, 401 | Sí | Sí |
| `/api/trabajador/resultados/<uuid:resultado_id>/` | GET | 401, 404 | No | Sí |
| `/api/psicologo/trabajadores/` | GET | 401, 403 | No | Sí |
| `/api/psicologo/trabajadores/<uuid:trabajador_id>/resultados/` | GET | 200, 401, 404 | Sí | Sí |
| `/api/psicologo/resultados/<uuid:resultado_id>/` | GET | 401, 404 | No | Sí |
| `/api/trabajador/evaluacion-inicial/resultado/` | GET | 401 | No | Sí |
| `/api/nuevo-trabajador/evaluaciones/<uuid:asignacion_id>/` | GET | 401, 404 | No | Sí |
| `/api/nuevo-trabajador/evaluaciones/<uuid:asignacion_id>/iniciar/` | POST | 200, 401 | Sí | Sí |
| `/api/nuevo-trabajador/evaluaciones/<uuid:asignacion_id>/respuestas/` | POST | 200, 400, 401, 404 | Sí | Sí |
| `/api/nuevo-trabajador/evaluaciones/<uuid:asignacion_id>/finalizar/` | POST | 401 | No | Sí |
| `/api/nuevo-trabajador/dashboard/` | GET | 401 | No | Sí |
| `/api/superadmin/instruments/` | GET, POST | 200, 201, 401, 403 | Sí | Sí |
| `/api/superadmin/instruments/<uuid:instrument_id>/` | GET, PATCH | 200, 401 | Sí | Sí |
| `/api/superadmin/instruments/<uuid:instrument_id>/activate/` | POST | 401 | No | Sí |
| `/api/superadmin/instruments/<uuid:instrument_id>/deactivate/` | POST | 401 | No | Sí |
| `/api/superadmin/assignments/` | GET, POST | 200, 400, 401, 403 | Sí | Sí |
| `/api/superadmin/assignments/unassigned-workers/` | GET | 200, 401 | Sí | Sí |
| `/api/superadmin/assignments/psychologists/` | GET | 401 | No | Sí |
| `/api/superadmin/assignments/<uuid:assignment_id>/finish/` | POST | 401 | No | Sí |
| `/api/superadmin/assignments/<uuid:assignment_id>/reassign/` | POST | 401 | No | Sí |
| `/api/superadmin/dashboard/summary/` | GET | 401 | No | Sí |
| `/api/superadmin/users/` | GET, POST | 200, 400, 401, 403 | Sí | Sí |
| `/api/superadmin/users/<uuid:user_id>/` | GET, PATCH | 400, 401 | No | Sí |
| `/api/superadmin/users/<uuid:user_id>/activate/` | POST | 401 | No | Sí |
| `/api/superadmin/users/<uuid:user_id>/deactivate/` | POST | 401 | No | Sí |
| `/api/superadmin/users/<uuid:user_id>/reset-password/` | POST | 401 | No | Sí |
| `/api/superadmin/users/<uuid:user_id>/role/` | POST | 401 | No | Sí |
| `/api/superadmin/areas/` | GET, POST, PATCH | 201, 401 | Sí | Sí |
| `/api/superadmin/areas/<uuid:item_id>/` | GET, POST, PATCH | 200, 401 | Sí | Sí |
| `/api/superadmin/areas/<uuid:item_id>/activate/` | GET, POST, PATCH | 401 | No | Sí |
| `/api/superadmin/areas/<uuid:item_id>/deactivate/` | GET, POST, PATCH | 401 | No | Sí |
| `/api/superadmin/cargos/` | GET, POST, PATCH | 201, 401 | Sí | Sí |
| `/api/superadmin/cargos/<uuid:item_id>/` | GET, POST, PATCH | 200, 401 | Sí | Sí |
| `/api/superadmin/cargos/<uuid:item_id>/activate/` | GET, POST, PATCH | 401 | No | Sí |
| `/api/superadmin/cargos/<uuid:item_id>/deactivate/` | GET, POST, PATCH | 401 | No | Sí |
| `/api/superadmin/instruments/<uuid:parent_id>/questions/` | GET, POST | 200, 400, 401 | Sí | Sí |
| `/api/superadmin/instruments/<uuid:parent_id>/questions/<uuid:item_id>/` | GET, PATCH | 401 | No | Sí |
| `/api/superadmin/instruments/<uuid:parent_id>/questions/<uuid:item_id>/activate/` | POST | 401 | No | Sí |
| `/api/superadmin/instruments/<uuid:parent_id>/questions/<uuid:item_id>/deactivate/` | POST | 401 | No | Sí |
| `/api/superadmin/instruments/<uuid:parent_id>/questions/<uuid:item_id>/move/` | POST | 401 | No | Sí |
| `/api/superadmin/instruments/<uuid:parent_id>/ranges/` | GET, POST | 200, 401 | Sí | Sí |
| `/api/superadmin/instruments/<uuid:parent_id>/ranges/<uuid:item_id>/` | GET, PATCH | 401 | No | Sí |
| `/api/superadmin/instruments/<uuid:parent_id>/ranges/<uuid:item_id>/activate/` | POST | 401 | No | Sí |
| `/api/superadmin/instruments/<uuid:parent_id>/ranges/<uuid:item_id>/deactivate/` | POST | 401 | No | Sí |
| `/api/superadmin/scales/` | GET, POST | 200, 401 | Sí | Sí |
| `/api/superadmin/scales/<uuid:item_id>/` | GET, PATCH | 401 | No | Sí |
| `/api/superadmin/scales/<uuid:item_id>/activate/` | POST | 401 | No | Sí |
| `/api/superadmin/scales/<uuid:item_id>/deactivate/` | POST | 401 | No | Sí |
| `/api/superadmin/scales/<uuid:parent_id>/options/` | GET, POST | 200, 401 | Sí | Sí |
| `/api/superadmin/scales/<uuid:parent_id>/options/<uuid:item_id>/` | GET, PATCH | 401 | No | Sí |
| `/api/superadmin/scales/<uuid:parent_id>/options/<uuid:item_id>/activate/` | POST | 401 | No | Sí |
| `/api/superadmin/scales/<uuid:parent_id>/options/<uuid:item_id>/deactivate/` | POST | 401 | No | Sí |
| `/api/superadmin/scales/<uuid:parent_id>/options/<uuid:item_id>/move/` | POST | 401 | No | Sí |
| `/api/auth/primer-acceso/` | GET | 401 | No | Sí |
| `/api/auth/primer-acceso/password/` | POST | 401 | No | Sí |
| `/api/auth/primer-acceso/politicas/` | GET | 401 | No | Sí |
| `/api/auth/primer-acceso/aceptar/` | POST | 401 | No | Sí |
| `/api/auth/login/` | POST | 200, 400, 401 | No | Sí |
| `/api/auth/me/` | GET | 401 | No | Sí |
| `/api/auth/refresh/` | POST | 401 | No | Sí |
| `/api/` | función Django | 200 | No | Sí |
| `/api/health/` | GET | 200 | No | Sí |
