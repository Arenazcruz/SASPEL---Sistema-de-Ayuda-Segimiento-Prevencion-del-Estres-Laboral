const { chromium } = require(process.env.SASPEL_PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict');
const base = process.env.SASPEL_FRONTEND_URL,
  api = process.env.VISUAL_API,
  f = JSON.parse(process.env.VISUAL_FIXTURE);
const phase = process.env.VISUAL_RUN,
  baseline = phase === 'antes',
  dir = path.join(process.env.SASPEL_UI_EVIDENCE, phase);
fs.mkdirSync(dir, { recursive: true });
const homes = {
  sa: 'superadmin',
  admin: 'admin',
  psi: 'psicologo',
  trab: 'trabajador',
  nuevo: 'nuevo-trabajador',
};
const { comprobarNavegacion, comprobarEstados, comprobarFiltros, comprobarAuditoria } = require('./interacciones.cjs');
const { crearInstrumento, asignarInstrumento, abrirInstrumentoAsignado } = require('./editor-instrumento.cjs');
const interacciones = [];
const common = ['perfil', 'notificaciones'];
function pathsFor(alias, home) {
  let paths = [home, ...common];
  if (['sa', 'admin'].includes(alias)) {
    const admin = [
      'personas',
      'personas/nuevo',
      'personas/' + f.worker,
      'personas/' + f.worker + '/editar',
      'personas/' + f.worker + '/password',
      'personas/asignaciones-profesionales',
      'institucion/areas',
      'institucion/cargos',
      'institucion/areas/' + f.area + '/cargos',
      'institucion/factores',
      'evaluaciones/instrumentos',
      'evaluaciones/instrumentos/' + f.instrumento + '/configurar',
      'evaluaciones/preguntas',
      'evaluaciones/escalas',
      'evaluaciones/rangos',
    ];
    paths.push(...admin.map((a) => home + '/' + a), 'reportes', 'administracion/auditoria');
    if (alias === 'sa')
      paths.push(
        'administracion/politicas',
        'administracion/trabajadores/' + f.worker + '/instrumentos',
      );
    else paths.push('admin/catalogo-factores');
  } else if (alias === 'psi')
    paths.push(
      'psicologo/trabajadores',
      ...['resultados', 'seguimiento', 'evolucion', 'animo', 'factores', 'instrumentos'].map(
        (s) => 'psicologo/trabajadores/' + f.worker + '/' + s,
      ),
      'psicologo/resultados/' + f.resultado,
      'psicologo/seguimientos/' + f.seg + '/recomendaciones',
      'psicologo/citas',
      'reportes',
    );
  else if (alias === 'trab')
    paths.push(
      ...[
        'resultados',
        'resultados/' + f.resultado,
        'animo',
        'factores',
        'evolucion',
        'citas',
        'instrumentos',
        'recomendaciones',
        'evaluacion/' + f.asignacion,
      ].map((a) => 'trabajador/' + a),
    );
  return paths;
}
const widths = [1920, 1440, 1280, 768, 390],
  metrics = [],
  audits = [],
  issues = [];
(async () => {
  const browser = await chromium.launch({ channel: 'msedge' });
  try {
    for (const [alias, home] of Object.entries(homes)) {
      const ctx = await browser.newContext({
          viewport: { width: 1440, height: 960 },
          locale: 'es-BO',
          timezoneId: 'America/La_Paz',
        }),
        p = await ctx.newPage();
      p.setDefaultTimeout(12000);
      await p.route('**/api/**', async (r) => {
        const u = new URL(r.request().url());
        await r.fulfill({ response: await r.fetch({ url: api + u.pathname + u.search }) });
      });
      p.on('pageerror', (e) => issues.push('JS ' + e.message));
      p.on('console', (m) => {
        if (m.type() === 'error' && !m.text().includes('Failed to load resource'))
          issues.push('console ' + m.text());
      });
      p.on('response', (response) => {
        const url = new URL(response.url());
        const simulated =
          alias === 'sa' && url.pathname === '/api/dashboard/' && response.status() === 503;
        if (response.status() >= 400 && !simulated)
          issues.push('HTTP ' + response.status() + ' ' + url.pathname);
      });
      p.on('requestfailed', (req) => {
        const reason = req.failure()?.errorText;
        if (reason && !reason.includes('ERR_ABORTED'))
          issues.push('Red ' + reason + ' ' + new URL(req.url()).pathname);
      });
      async function measure(label, ordinary = true, shot = false) {
        await p.waitForLoadState('networkidle');
        for (const width of widths) {
          await p.setViewportSize({ width, height: width < 500 ? 844 : 960 });
          await p.evaluate(() => new Promise(requestAnimationFrame));
          const data = await p.evaluate(() => ({
            over: document.documentElement.scrollWidth > innerWidth + 1,
            broken: [...document.images].filter((im) => im.complete && !im.naturalWidth).length,
            shell: !!document.querySelector('[data-workspace]'),
            main: document.querySelectorAll('main').length,
            title: (
              document.querySelector('[role=dialog] h1') || document.querySelector('main h1')
            )?.textContent?.trim(),
            home: document.querySelector('.sidebar .home')?.getAttribute('href'),
            crumb: !!document.querySelector('.crumbs [aria-current=page]'),
            activeLink: !!document.querySelector('.sidebar .nav-link[aria-current=page]'),
            account: !!document.querySelector('.topbar .account-trigger'),
          }));
          metrics.push({ alias, label, width, ...data });
          if (
            !baseline &&
            (data.over ||
              data.broken ||
              !data.title ||
              data.main !== 1 ||
              ordinary !== data.shell ||
              (ordinary &&
                (data.home !== '/dashboard/' + home ||
                  !data.crumb ||
                  !data.activeLink ||
                  !data.account)))
          )
            issues.push(JSON.stringify({ alias, label, width, ...data }));
          if (shot && [390, 1440, 1920].includes(width))
            await p.screenshot({
              path: path.join(dir, alias + '-' + label + '-' + width + '.png'),
              animations: 'disabled',
            });
          if (!baseline && [390, 1440].includes(width)) {
            if (!(await p.evaluate(() => Boolean(window.axe))))
              await p.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
            const hits = await p.evaluate(async () => {
              const z = await axe.run(document, {
                runOnly: {
                  type: 'tag',
                  values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa'],
                },
                resultTypes: ['violations'],
              });
              return z.violations.map((v) => ({
                rule: v.id,
                nodes: v.nodes
                  .slice(0, 3)
                  .map((n) => ({ target: n.target, html: n.html.slice(0, 210) })),
              }));
            });
            audits.push({ alias, label, width, hits });
            if (hits.length) issues.push('axe ' + JSON.stringify({ alias, label, width, hits }));
          }
        }
        fs.writeFileSync(
          path.join(dir, 'revision.json'),
          JSON.stringify({ metrics, audits, interacciones, issues }, null, 2),
        );
        await p.setViewportSize({ width: 1440, height: 960 });
      }
      if (alias === 'sa') {
        await p.goto(base);
        await measure('portada', false, true);
      }
      await p.goto(base + '/login');
      if (alias === 'sa') await measure('login', false, true);
      await p.locator('#email').fill('demo.' + alias + '@saspel.com');
      await p.locator('#password').fill(process.env.VISUAL_PWD);
      await p.locator('button[type=submit]').click();
      if (alias === 'nuevo') {
        await p.waitForURL('**/primer-acceso/password');
        await measure('password', false, true);
        await p.locator('#new-password').fill(process.env.VISUAL_PWD + 'B7!');
        await p.locator('#password-confirmation').fill(process.env.VISUAL_PWD + 'B7!');
        await p.locator('button[type=submit]').click();
        await p.getByRole('checkbox').waitFor();
        await measure('politicas', false, true);
        await p.getByRole('checkbox').check();
        await p.getByRole('button', { name: 'Aceptar y continuar' }).click();
      }
      await p.waitForURL(base + '/dashboard/' + home);
      if (!baseline) {
        const checks = [['navegación persistente', () => comprobarNavegacion(p, home, base)]];
        if (alias !== 'sa') checks.push(['tarea principal del panel', async () => {
          if (alias === 'nuevo') {
            await p.getByRole('heading', {name:'Mi incorporación'}).waitFor();
            assert.equal(await p.getByRole('progressbar').getAttribute('value'), '2');
            await p.getByRole('button', {name:'Comenzar evaluación'}).waitFor();
            return;
          }
          const destino = {
            admin:['Asignar profesional', '/dashboard/admin/personas/asignaciones-profesionales'],
            psi:['Revisar solicitudes', '/dashboard/psicologo/citas'],
            trab:['Ver mis resultados', '/dashboard/trabajador/resultados'],
          }[alias];
          const resumen = p.locator('app-indicadores');
          await resumen.locator('.more-metrics summary').click();
          await resumen.locator('.metric-values').waitFor();
          await resumen.getByRole('link', {name:new RegExp(destino[0])}).click();
          await p.waitForURL(base + destino[1]);
        }]);
        if (alias === 'sa' || alias === 'admin')
          checks.push(
            ['desplazamiento de auditoría', () => comprobarAuditoria(p, base, f.admin)],
            ['creación y edición de un instrumento', () => crearInstrumento(p, base, home, measure)],
          );
        if (alias === 'psi')
          checks.push(['asignar el instrumento creado', () => asignarInstrumento(p, base, f.worker)]);
        if (alias === 'trab')
          checks.push(['abrir el instrumento asignado', () => abrirInstrumentoAsignado(p, base)]);
        if (alias === 'sa')
          checks.push(
            ['carga, error y reintento', () => comprobarEstados(p)],
            ['filtros, teclado y diálogo', () => comprobarFiltros(p, base)],
          );
        for (const [nombre, fn] of checks) {
          try {
            await fn();
            interacciones.push({ alias, nombre, ok: true });
          } catch (err) {
            issues.push(nombre + ' ' + alias + ' ' + err.message.split('Call log:')[0]);
            interacciones.push({ alias, nombre, ok: false });
          }
          await p.setViewportSize({ width: 1440, height: 960 });
          await p.goto(base + '/dashboard/' + home);
        }
      }
      for (const [i, partial] of pathsFor(alias, home).entries()) {
        const target = base + '/dashboard/' + partial;
        await p.goto(target);
        await p.waitForLoadState('networkidle');
        if (p.url().split('?')[0] !== target) {
          issues.push(
            'Enlace directo ' + alias + ' ' + partial + ' → ' + new URL(p.url()).pathname,
          );
        }
        if (
          !baseline &&
          ['sa', 'admin'].includes(alias) &&
          /\/personas\/(nuevo|[\da-f-]{36})(\/editar|\/password)?$/.test(partial)
        ) {
          const dialog = p.getByRole('dialog', { name: 'Gestión de usuario' });
          if (!(await dialog.isVisible())) issues.push('Falta el diálogo de ' + partial);
        }
        const label =
          i === 0
            ? 'inicio'
            : partial
                .replaceAll(f.worker, 'trabajador-id')
                .replaceAll(f.area, 'area-id')
                .replaceAll(f.resultado, 'resultado-id')
                .replaceAll(f.seg, 'seguimiento-id')
                .replaceAll(f.asignacion, 'asignacion-id')
                .replaceAll(f.instrumento, 'instrumento-id')
                .replaceAll('/', '-');
        await measure(
          label,
          true,
          i === 0 ||
            (['sa', 'trab', 'psi'].includes(alias) &&
              [
                'superadmin/personas',
                'trabajador/instrumentos',
                'psicologo/trabajadores',
                'reportes',
              ].includes(partial)),
        );
      }
      if (alias === 'nuevo') {
        await p.goto(base + '/dashboard/' + home);
        await p.getByRole('button', { name: 'Comenzar evaluación' }).click();
        await p.getByRole('radio').first().waitFor();
        await measure('evaluacion', true, true);
      }
      if (['sa', 'admin'].includes(alias)) {
        for (const old of [
          'trabajadores',
          'nuevos-trabajadores',
          'psicologos',
          ...(alias === 'sa' ? ['administradores'] : []),
        ]) {
          await p.goto(base + '/dashboard/' + home + '/personas/' + old + '?search=Ana');
          await p.waitForURL('**/personas?**');
          assert.equal(new URL(p.url()).searchParams.get('search'), 'Ana');
        }
      }
      for (const target of [
        '/dashboard',
        '/dashboard/desconocida',
        '/dashboard/' + (alias === 'sa' ? 'admin' : 'superadmin'),
      ]) {
        await p.goto(base + target);
        await p.waitForURL(base + '/dashboard/' + home);
      }
      await p.unrouteAll({ behavior: 'wait' });
      await ctx.close();
    }
  } finally {
    fs.writeFileSync(
      path.join(dir, 'revision.json'),
      JSON.stringify({ metrics, audits, interacciones, issues }, null, 2),
    );
    await browser.close();
  }
  if (issues.length) {
    console.error(issues.slice(0, 12));
    process.exitCode = 1;
  }
})().catch((e) => {
  console.error(e.message.split('Call log:')[0]);
  process.exitCode = 1;
});
