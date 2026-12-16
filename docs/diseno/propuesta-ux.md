# SASPEL · Primera propuesta de experiencia de uso

SASPEL atiende a una sola institución, CRECER IFD. La propuesta sitúa la tarea de cada rol al inicio y reserva los indicadores para la consulta. Se implementó con las plantillas Angular 21.2.21, los controles HTML y los estilos SCSS del proyecto. Las capturas utilizan cuentas de demostración.

## Hallazgos y cambios

| Punto de partida | Cambio visible |
| --- | --- |
| Las tarjetas de herramientas e indicadores tenían un peso visual parecido. Había que leer varias antes de elegir una tarea. | El trabajador puede abrir **Mis instrumentos** desde la cabecera. El psicólogo encuentra **Mi agenda y citas** en esa misma posición, seguida de sus trabajadores asignados. |
| En administración, las cifras y los usuarios recientes ocupaban varias filas de tarjetas. | **Nuevo usuario** abre el flujo existente. Los indicadores se leen juntos y la lista de personas comparte espacio con los registros recientes. Cada rol ve los datos que ya le corresponden. |
| El menú móvil administrativo abría sin trasladar el foco. La navegación con tabulador permitía llegar al contenido de fondo. | El foco entra al menú, recorre sus enlaces en ambos sentidos y vuelve al botón con Escape. Al elegir una sección, pasa al contenido. |
| Había formularios con dos marcos superpuestos, bordes de campo poco visibles y acciones secundarias con estilos diferentes. | Las etiquetas preceden al campo, la ayuda queda junto al dato y los mensajes de validación se asocian al control. Los diálogos conservan el cierre visible al desplazarse. |
| El nombre accesible de algunos enlaces de marca omitía texto visible. En móvil, la tabla de reportes requería un gesto táctil para ver las últimas columnas. | El enlace se anuncia con su marca visible. Las tablas desplazables tienen un nombre, permiten recibir foco y asocian cada columna con su encabezado. |

## Sistema visual

| Uso | Decisión |
| --- | --- |
| Identidad | Verde `#007534` para la acción principal. Naranja `#F89A1C` como acento corto. Crema `#FFEDBA` para resaltar con texto oscuro. Se reutilizan el logotipo, las fotografías y los pictogramas locales. |
| Lectura y superficies | Fondo `#F8F8F4`, superficie blanca, superficie secundaria `#F1F3ED`, texto principal `#1C3026` y secundario `#526357`. |
| Bordes e interacción | Separador `#D8DED6`, borde de campo `#78887C`, hover de acción `#005A29` y foco `#00642F`. El control deshabilitado usa texto `#59665C` sobre `#EAEDE8`. |
| Estados | Éxito, advertencia, error e información tienen parejas de texto y fondo. El texto explica qué ocurrió. Las acciones de reintento permanecen junto al mensaje. |
| Tipografía | Georgia en títulos de página y Segoe UI en navegación, formularios y tablas. Cuerpo de 16 px, etiquetas de 14 px y texto auxiliar de 13 px. Los títulos crecen con el ancho disponible. |
| Ritmo | Escala de 4, 8, 12, 16, 24, 32 y 48 px. Radio de 6 px en controles, 10 px en paneles y 16 px en fotografías. La sombra de mayor profundidad identifica las capas superpuestas. |

Los valores viven en [_tokens.scss](../../frontend/src/styles/_tokens.scss). Los patrones reutilizables están en [_controls.scss](../../frontend/src/styles/_controls.scss), [_estados.scss](../../frontend/src/styles/_estados.scss) y [_tablas.scss](../../frontend/src/styles/_tablas.scss).

## Demostración

1. Con una cuenta de trabajador, abre **Mis instrumentos** y vuelve al panel para consultar **Mis resultados**. [Comparativa de trabajador](comparativa-trabajador.webp)
2. Con una cuenta de psicólogo, abre **Mi agenda y citas** y vuelve para consultar **Mis trabajadores**. [Paneles por rol en móvil](paneles-movil.webp)
3. Como administrador, abre **Nuevo usuario**, desplázate por el formulario y ciérralo con Escape. En **Reportes operativos**, enfoca la tabla y usa las flechas para ver las columnas en móvil. [Comparativa de administración](comparativa-admin.webp)

## Verificación

Se compiló la aplicación en producción y se ejecutaron las 223 pruebas de Angular y las 445 pruebas versionadas de Django, incluidos los recorridos de navegador. Se verificaron inicio de sesión, primer acceso, asignación de instrumentos, guardado y finalización de evaluaciones, gestión de usuarios, consulta de resultados y reportes. La prueba de usuarios cubre también el recorrido de teclado del menú móvil.

La revisión final en Edge cubrió 40 vistas y estados a 320, 390, 768, 1280 y 1440 px. Las 200 combinaciones quedaron libres de desbordamiento horizontal de página e imágenes rotas. En 80 revisiones automáticas con axe-core, a 390 y 1440 px, las reglas WCAG A/AA ejecutadas terminaron con cero incidencias. Las tablas anchas conservan su propio desplazamiento horizontal.

Se compararon capturas iniciales y posteriores con datos sintéticos. Se verificaron los estados de hover, foco, control deshabilitado, carga, error y reintento. El contraste del borde de campo sobre blanco pasó de 1,48 a 3,74 a 1. El texto blanco sobre el verde principal alcanza 5,84 a 1 y el foco sobre blanco, 7,33 a 1.

## Componentes candidatos para una segunda etapa

| Prioridad | Componente de PrimeNG v21 | Primer sitio donde probarlo | Qué debe conservar |
| --- | --- | --- | --- |
| 1 | [Table y paginación](https://v21.primeng.org/table) | Listado de personas | Filtros y página en la consulta actual, acciones por rol y desplazamiento horizontal con teclado. |
| 2 | [Dialog](https://v21.primeng.org/dialog) | Alta y edición de instrumentos | El foco inicial, Escape, el retorno al botón de origen y la protección mientras se guarda. |
| 3 | [Select con filtro](https://v21.primeng.org/select) | Selección de área y cargo cuando el catálogo sea largo | Los identificadores actuales, la dependencia entre área y cargo y la edición de registros históricos. |

La incorporación de cualquiera de estos componentes queda sujeta a autorización.
