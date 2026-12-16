import { FunctionalRole, ROLE_DASHBOARDS } from '../../core/auth/auth.models';

export interface NavItem {
  label: string;
  path: string;
  icon: string;
}
export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}
export interface Crumb {
  label: string;
  path?: string;
}
export const ROLE_LABEL: Record<FunctionalRole, string> = {
  NUEVO_TRABAJADOR: 'Nuevo trabajador',
  TRABAJADOR: 'Trabajador',
  PSICOLOGO: 'Psicólogo',
  ADMIN: 'Administrador',
  SUPERADMIN: 'Superadministrador',
};

const item = (label: string, path: string, icon: string): NavItem => ({ label, path, icon });
const group = (id: string, label: string, ...items: NavItem[]): NavGroup => ({ id, label, items });

export function navigation(role: FunctionalRole): NavGroup[] {
  const base = ROLE_DASHBOARDS[role];
  const local = (label: string, slug: string, icon: string) => item(label, base + '/' + slug, icon);
  const report = item('Reportes operativos', '/dashboard/reportes', 'chart-bar');
  if (role === 'NUEVO_TRABAJADOR') return [];
  if (role === 'TRABAJADOR')
    return [
      group(
        'wellbeing',
        'Mi bienestar',
        local('Instrumentos', 'instrumentos', 'clipboard'),
        local('Resultados', 'resultados', 'file-check'),
        local('Evolución', 'evolucion', 'chart-line'),
        local('Estado de ánimo', 'animo', 'heart'),
        local('Factores psicosociales', 'factores', 'sliders-h'),
      ),
      group(
        'care',
        'Acompañamiento',
        local('Citas', 'citas', 'calendar'),
        local('Recomendaciones', 'recomendaciones', 'comments'),
      ),
    ];
  if (role === 'PSICOLOGO')
    return [
      group(
        'care',
        'Atención profesional',
        local('Trabajadores asignados', 'trabajadores', 'users'),
        local('Agenda de citas', 'citas', 'calendar'),
        report,
      ),
    ];
  return [
    group(
      'people',
      'Personas',
      local('Usuarios', 'personas', 'users'),
      local('Asignaciones profesionales', 'personas/asignaciones-profesionales', 'user-plus'),
    ),
    group(
      'institution',
      'Institución',
      local('Áreas', 'institucion/areas', 'sitemap'),
      local('Cargos', 'institucion/cargos', 'briefcase'),
      local('Factores psicosociales', 'institucion/factores', 'sliders-h'),
    ),
    group(
      'evaluations',
      'Evaluaciones',
      local('Instrumentos', 'evaluaciones/instrumentos', 'clipboard'),
      local('Preguntas', 'evaluaciones/preguntas', 'question-circle'),
      local('Escalas de respuesta', 'evaluaciones/escalas', 'list'),
      local('Rangos de interpretación', 'evaluaciones/rangos', 'chart-line'),
    ),
    group(
      'governance',
      'Control',
      report,
      item('Auditoria', '/dashboard/administracion/auditoria', 'history'),
      ...(role === 'SUPERADMIN'
        ? [item('Políticas y versiones', '/dashboard/administracion/politicas', 'file-edit')]
        : []),
    ),
  ];
}

const DETAIL_TITLES: Record<string, string> = {
  resultados: 'Resultados del trabajador',
  seguimiento: 'Seguimiento',
  evolucion: 'Evolución',
  animo: 'Estado de ánimo',
  factores: 'Factores psicosociales',
  instrumentos: 'Instrumentos asignados',
  recomendaciones: 'Recomendaciones',
  nuevo: 'Nuevo usuario',
  editar: 'Editar usuario',
  configurar: 'Configurar instrumento',
  password: 'Restablecer contraseña',
  cargos: 'Cargos del área',
};
export function locationFor(
  url: string,
  role: FunctionalRole,
  sections: NavGroup[],
): { active: string; trail: Crumb[] } {
  const path = url.split(/[?#]/)[0],
    home = ROLE_DASHBOARDS[role],
    parts = path.split('/');
  const start: Crumb = { label: 'Inicio', path: home };
  if (path === home) return { active: home, trail: [{ label: 'Inicio' }] };
  const fixed = [
    item('Mi perfil', '/dashboard/perfil', 'user'),
    item('Notificaciones', '/dashboard/notificaciones', 'bell'),
    ...sections.flatMap((s) => s.items),
  ];
  let parent = fixed
    .filter((l) => path === l.path || path.startsWith(l.path + '/'))
    .sort((a, b) => b.path.length - a.path.length)[0];
  if (path.includes('/psicologo/resultados/') || path.includes('/psicologo/seguimientos/'))
    parent = fixed.find((l) => l.path === home + '/trabajadores')!;
  if (path.includes('/trabajador/evaluacion/'))
    parent = fixed.find((l) => l.path === home + '/instrumentos')!;
  if (path.endsWith('/catalogo-factores'))
    parent = fixed.find((l) => l.path === home + '/institucion/factores')!;
  if (path.includes('/administracion/trabajadores/'))
    parent = fixed.find((l) => l.path === home + '/personas')!;
  if (parent && (path === parent.path || path.endsWith('/catalogo-factores')))
    return { active: parent.path, trail: [start, { label: parent.label }] };
  let detail = DETAIL_TITLES[parts.at(-1)!] || 'Detalle';
  if (path.includes('/evaluacion/'))
    detail = role === 'NUEVO_TRABAJADOR' ? 'Evaluación inicial' : 'Evaluación';
  else if (path.includes('/resultados/')) detail = 'Detalle del resultado';
  else if (parent?.path.endsWith('/personas') && detail === 'Detalle') detail = 'Ficha de usuario';
  return {
    active: parent?.path ?? home,
    trail: [
      start,
      ...(parent ? [{ label: parent.label, path: parent.path }] : []),
      { label: detail },
    ],
  };
}
