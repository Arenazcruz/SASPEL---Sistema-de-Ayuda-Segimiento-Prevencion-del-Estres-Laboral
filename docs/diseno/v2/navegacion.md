# SASPEL V2 · Inventario previo y matriz de navegación

Punto de partida del 29 de noviembre de 2026, commit `dd94fa8`. La compilación de producción, 223 pruebas Angular y 445 pruebas Django pasaron antes de intervenir. La última cifra incluye los tres recorridos de navegador del repositorio sobre una base temporal.

## Auditoría

El árbol público contenía portada, login y redirección de URL desconocida al inicio. El área de primer acceso mostraba contraseña y políticas según el estado que devuelve el servidor. Las rutas ordinarias compartían los guards de sesión y primer acceso en `/dashboard`, pero el único layout con menú estaba montado por separado bajo `admin` y `superadmin`. Al pasar de administración a reportes, políticas, auditoría, asignación de instrumentos, notificaciones o perfil se destruía ese layout. Para los otros tres roles la cabecera desaparecía al salir del panel y los módulos dependían de enlaces «Volver». Los detalles y formularios administrativos abrían sobre el listado de personas.

`admin/catalogo-factores` e `admin/institucion/factores` llegaban al mismo catálogo. Las cuatro rutas históricas de categorías de personas redirigían al listado filtrado y preservaban la búsqueda. Las rutas con identificadores necesitan el trabajador, resultado, área, asignación o seguimiento seleccionado. La recarga debe reconstruir el contexto desde la URL. La ruta base de dashboard y los intentos de acceso a otro rol deben resolver al panel autorizado.

## Matriz

Las rutas de esta tabla parten de `/dashboard/`. Las rutas con parámetros se abren desde su listado o desde el contexto del registro.

| Rol | Panel y destinos autorizados | Componentes y operaciones |
| --- | --- | --- |
| Todos después del primer acceso | `perfil`, `notificaciones`, panel propio | Perfil, notificaciones y cierre de sesión. |
| NUEVO_TRABAJADOR | `nuevo-trabajador`, `nuevo-trabajador/evaluacion/:asignacionId` | Bienvenida, evaluación inicial, respuestas, guardado, finalización y consulta del resultado disponible. |
| TRABAJADOR | `trabajador`, `trabajador/instrumentos`, `trabajador/evaluacion/:asignacionId`, `trabajador/resultados`, `trabajador/resultados/:resultadoId`, `trabajador/evolucion`, `trabajador/animo`, `trabajador/factores`, `trabajador/citas`, `trabajador/recomendaciones` | Panel, asignaciones, evaluación, resultados y detalle, evolución, registro de ánimo y factores, citas y recomendaciones. |
| PSICOLOGO | `psicologo`, `psicologo/citas`, `psicologo/trabajadores`, `psicologo/trabajadores/:trabajadorId/{resultados,seguimiento,evolucion,animo,factores,instrumentos}`, `psicologo/resultados/:resultadoId`, `psicologo/seguimientos/:seguimientoId/recomendaciones`, `reportes` | Panel profesional, trabajadores asignados, agenda, seguimiento, evolución, instrumentos, resultados, recomendaciones y reportes autorizados. |
| ADMIN | `admin`, rutas administrativas bajo `admin/`, `admin/catalogo-factores`, `administracion/auditoria`, `reportes` | Gestión de la institución CRECER IFD mediante los servicios institucionales. |
| SUPERADMIN | `superadmin`, rutas administrativas bajo `superadmin/`, `administracion/{auditoria,politicas}`, `administracion/trabajadores/:trabajadorId/instrumentos`, `reportes` | Gestión global, políticas y versiones, asignaciones y auditoría. |

| Rutas administrativas compartidas bajo el prefijo del rol | Componentes y operaciones |
| --- | --- |
| `personas`, `personas/nuevo`, `personas/:id`, `personas/:id/editar`, `personas/:id/password` | Listado filtrable, alta, ficha, edición y restablecimiento de contraseña. |
| `personas/asignaciones-profesionales` | Vínculos, reasignaciones, cierres, trabajadores sin asignar y carga por psicólogo. |
| `institucion/areas`, `institucion/areas/:id/cargos`, `institucion/cargos`, `institucion/factores` | Áreas, catálogo de cargos, relación de cargos por área y factores psicosociales. |
| `evaluaciones/{instrumentos,preguntas,escalas,rangos}` | Instrumentos, preguntas, escalas con sus opciones y rangos de interpretación. |
| `personas/{nuevos-trabajadores,trabajadores,psicologos}` | Enlaces históricos al listado con filtro de rol. Superadmin también dispone de `personas/administradores`. |

Fuera del panel están `/`, `/login`, `/primer-acceso/password` y `/primer-acceso/politicas`. El primer acceso usa navegación secuencial y cierre de sesión. El guard decide el siguiente paso autorizado. La evaluación inicial posterior puede mantener el menú del nuevo trabajador.

## Decisión de diseño

El análisis de UI/UX Pro Max para salud ocupacional y confidencialidad recomienda una retícula clara, jerarquía legible, navegación predecible y controles accesibles. Se adopta el patrón de estructura persistente de Sakai. En SASPEL el verde institucional identifica acciones y selección, el naranja aporta orientación puntual y el crema distingue las superficies de bienvenida. Los controles emplean etiquetas visibles, focos contrastados, estados textuales y zonas táctiles amplias. Los enlaces contextuales conducen a los registros autorizados mediante sus identificadores reales.

Sakai Angular 21 distribuye su plantilla bajo MIT. PrimeNG 21 Community y el preset de PrimeUIX usan MIT. UI/UX Pro Max usa MIT y Playwright MCP usa Apache-2.0. [Sakai](https://github.com/primefaces/sakai-ng) · [PrimeNG](https://github.com/primefaces/primeng) · [UI/UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) · [Playwright MCP](https://github.com/microsoft/playwright-mcp)
