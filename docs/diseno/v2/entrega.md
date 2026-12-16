# SASPEL V2 · Entrega del rediseño

29 de noviembre de 2026 · CRECER IFD · Rama local `feature/redisenio-ui-integral`

Las pantallas autenticadas comparten el mismo menú, la cuenta y una ruta de navegación que permite regresar al panel del rol. Un psicólogo puede abrir la ficha de un trabajador, revisar su evolución y pasar a la agenda desde el mismo espacio. En un teléfono, el botón de menú abre los mismos destinos y devuelve el foco al contenido al elegir uno. [Matriz de rutas y permisos](navegacion.md)

## Qué cambia para cada rol

| Rol | Tarea que organiza el panel | Antes y después a 1440 px |
| --- | --- | --- |
| Nuevo trabajador | Ve la evaluación asignada y su estado. Puede comenzarla, guardar respuestas parciales y volver a una evaluación en curso. | [Panel de bienvenida](capturas/nuevo-trabajador.webp) |
| Trabajador | Accede a sus instrumentos, resultados, citas y registros diarios. La evolución muestra el intervalo real entre evaluaciones y conserva la tabla con fechas y puntajes. | [Panel de bienestar](capturas/trabajador.webp) |
| Psicólogo | Abre el seguimiento de un trabajador asignado o pasa a la agenda. Los indicadores y alertas corresponden al alcance profesional de su cuenta. | [Panel profesional](capturas/psicologo.webp) |
| Administrador | Gestiona personas y vínculos de CRECER IFD. Puede pasar del directorio a las asignaciones, los instrumentos y los reportes institucionales. | [Administración institucional](capturas/administrador.webp) |
| Superadministrador | Supervisa accesos y actividad del sistema y entra directamente a la gestión de políticas y versiones. | [Control del sistema](capturas/superadministrador.webp) |

Las capturas del servidor Playwright MCP reúnen los cinco paneles a 1280 × 720 px, antes y después del rediseño. [Comparativa de los cinco roles](capturas/paneles-mcp.webp)

El primer acceso tiene su propio encabezado con cierre de sesión y un indicador de paso. El servidor sigue determinando si corresponde cambiar la contraseña o aceptar las políticas vigentes. Una vez autorizado, el nuevo trabajador conserva la navegación de su rol incluso durante la evaluación. [Primer acceso en móvil](capturas/primer-acceso-movil.webp) · [Evaluación en móvil](capturas/evaluacion-movil.webp)

El directorio conserva búsqueda, filtros, paginación y formularios de alta, edición y restablecimiento con URL propia. Las tablas anchas se desplazan dentro de una región con foco. En reportes, los filtros se apilan en móvil y el calendario conserva el formato de fecha que recibe la API. [Directorio a 1440 px](capturas/directorio.webp) · [Reportes a 390 px](capturas/reportes-movil.webp)

## Implementación

El layout de Sakai sirvió de referencia para el menú lateral y la cabecera persistentes. El árbol de Angular usa un único `router-outlet` principal dentro de ese layout para las rutas ordinarias. Los formularios de personas mantienen su salida anidada en un diálogo. Los guards y proveedores existentes deciden la sesión, el rol y el ámbito institucional. Se mantiene Angular 21 y la arquitectura MVVM. [Layout](../../../frontend/src/app/shared/workspace/workspace-layout.ts) · [Mapa de navegación](../../../frontend/src/app/shared/workspace/navigation.ts) · [Rutas](../../../frontend/src/app/app.routes.ts)

El verde `#007534` identifica las acciones principales y la selección. El naranja `#F89A1C` señala detalles de orientación y el crema `#FFEDBA` distingue la bienvenida y el primer acceso. Las variables compartidas definen superficies, foco, bordes, estados, espaciado y tipografía. El mismo tema configura los componentes PrimeNG y sus etiquetas en español. [Tokens](../../../frontend/src/styles/_tokens.scss) · [Tema PrimeNG](../../../frontend/src/app/shared/workspace/saspel-theme.ts)

| Dependencia o referencia | Versión utilizada | Uso y licencia |
| --- | --- | --- |
| Angular / Angular CDK | 21.2.21 / 21.2.14 | Aplicación y compatibilidad de componentes. MIT. |
| PrimeNG Community | 21.1.10 | Tablas, paginación, selectores, calendarios, campos, diálogos, menús, mensajes, etiquetas, progreso, skeletons y gráficos. MIT. |
| PrimeUIX Themes / PrimeIcons | 2.0.3 / 7.0.0 | Base Aura personalizada y una familia de iconos. MIT. |
| Chart.js | 4.5.1 | Gráfico de evolución con carga diferida. MIT. |
| Sakai Angular | 21.0.0 | Referencia estructural de la navegación. MIT. |
| UI/UX Pro Max CLI | 2.15.0 | Instalación global para Codex con `uipro init --ai codex --global` y generación de pautas de diseño para salud ocupacional. MIT. |
| Playwright / Playwright MCP | 1.62.1 / 0.0.86 | Recorridos de navegador y verificación de los cinco paneles mediante el servidor MCP de Microsoft. Apache-2.0. |
| MCP SDK / axe-core | 1.32.2 / 4.14.1 | Cliente de pruebas y revisión automática de accesibilidad. MIT y MPL-2.0 respectivamente. |

Las herramientas de verificación se instalan en el directorio de pruebas. El paquete inicial de producción pasó de 322,19 a 487,41 kB, dentro del presupuesto configurado de 500 kB. Angular estima 125,89 kB de transferencia inicial. [Dependencias de la aplicación](../../../frontend/package.json) · [Dependencias de verificación](../../../frontend/e2e/ui-v2/package.json)

## Verificación

| Comprobación | Resultado |
| --- | --- |
| Compilación de producción | Completada antes y después del rediseño. |
| Pruebas Angular versionadas | 223 aprobadas antes y 223 después. |
| Pruebas Django versionadas e integración | 445 aprobadas antes y 445 después, incluidos los tres recorridos existentes de navegador. |
| Navegación y responsive | 75 combinaciones de vista y rol, cada una a 1920, 1440, 1280, 768 y 390 px. La matriz final completó 375 comprobaciones. |
| Accesibilidad automática | 150 análisis con axe en las vistas de 1440 y 390 px. Cero infracciones detectadas por las reglas WCAG A/AA ejecutadas. |
| Navegador y recursos | Microsoft Edge con Chromium. Cero errores inesperados de consola, respuestas HTTP fallidas, imágenes rotas o desbordamientos horizontales de página en el recorrido final. |

El recuento incluye la portada, el login y los pasos obligatorios de primer acceso. Las rutas compartidas se comprueban con cada rol autorizado. Además de abrir las URL directamente, la prueba cambia de módulo sin reinstanciar el layout, utiliza el menú de perfil y las notificaciones, abre y cierra el menú móvil con teclado y verifica el foco. Comprueba los enlaces históricos y las redirecciones por rol. Las interacciones incluyen filtros sin resultados, selección de fecha, cierre de diálogo y recuperación tras un error de carga simulado. Los tres ensayos de negocio comprueban operaciones reales sobre el backend temporal, como crear una cuenta, asignar y completar un instrumento y consultar los resultados. Los datos y las cuentas de todas las capturas proceden de la semilla de demostración en un PostgreSQL temporal. [Resultados por rol](verificacion.json) · [Prueba de navegación](../../../frontend/e2e/ui-v2/rutas.cjs) · [Cliente de Playwright MCP](../../../frontend/e2e/ui-v2/mcp.mjs)

### Reproducir la matriz

Con las dependencias del proyecto, PostgreSQL local y Microsoft Edge disponibles, ejecutar en PowerShell desde la raíz de SASPEL.

~~~powershell
npm ci --prefix frontend
npm run build --prefix frontend
npm ci --prefix frontend/e2e/ui-v2
$env:PYTHONPATH = (Resolve-Path frontend/e2e/ui-v2).Path
.venv/Scripts/python.exe backend/tests/run_isolated.py --browser test_rutas
~~~

La prueba crea cinco cuentas autorizadas con una contraseña aleatoria. Guarda las capturas PNG, las inspecciones MCP y la matriz detallada en `.cache/ux-v2/entrega/`. El informe versionado conserva los nombres de las rutas y los resultados por rol. [Sakai](https://github.com/primefaces/sakai-ng) · [PrimeNG](https://github.com/primefaces/primeng) · [UI/UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) · [Playwright MCP](https://github.com/microsoft/playwright-mcp)
