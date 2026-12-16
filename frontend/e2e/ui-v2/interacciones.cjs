const assert = require('node:assert/strict');

async function comprobarNavegacion(page, home, base) {
  const shell = page.locator('[data-workspace]');
  await shell.evaluate((el) => {
    el.dataset.comprobacion = 'misma-sesion';
  });
  const account = page.getByRole('button', { name: 'Menú de perfil' });
  await account.click();
  await page.getByRole('menuitem', { name: 'Ver mi perfil' }).click();
  await page.waitForURL(base + '/dashboard/perfil');
  await page
    .locator('.sidebar .nav-link[aria-current=page]')
    .filter({ hasText: 'Mi perfil' })
    .waitFor();
  await page.getByRole('link', { name: 'Abrir notificaciones' }).click();
  await page.waitForURL(base + '/dashboard/notificaciones');
  await page
    .locator('.crumbs [aria-current=page]')
    .filter({ hasText: /Notificaciones/i })
    .waitFor();
  await page.locator('.desktop-toggle').click();
  await page.locator('.desktop-toggle[aria-expanded=false]').waitFor();
  await page.locator('.desktop-toggle').click();
  await page.setViewportSize({ width: 390, height: 844 });
  const toggle = page.locator('.mobile-toggle');
  await toggle.click();
  const drawer = page.getByRole('dialog', { name: /Navegación/ });
  await drawer.waitFor();
  await page.keyboard.press('Escape');
  await page.waitForFunction(
    () => document.activeElement === document.querySelector('.mobile-toggle'),
  );
  await toggle.click();
  await drawer.getByRole('link', { name: 'Inicio', exact: true }).click();
  await page.waitForURL(base + '/dashboard/' + home);
  await page.waitForFunction(() => document.activeElement === document.getElementById('sa-main'));
  assert.equal(await shell.getAttribute('data-comprobacion'), 'misma-sesion');
  await page.setViewportSize({ width: 1440, height: 960 });
}

async function comprobarEstados(page) {
  const panel = page.locator('app-indicadores');
  const button = panel.getByRole('button', { name: 'Actualizar indicadores' });
  await panel.locator('.metric-values').waitFor();
  let release;
  const pending = new Promise((resolve) => {
    release = resolve;
  });
  await page.route(
    '**/api/dashboard/',
    async (route) => {
      await pending;
      await route.fulfill({ status: 503, contentType: 'application/json', body: '{}' });
    },
    { times: 1 },
  );
  try {
    await button.click();
    await panel.locator('p-skeleton').first().waitFor();
    assert.ok(await button.isDisabled());
  } finally {
    release();
  }
  await panel.getByRole('alert').waitFor();
  await button.click();
  await panel.locator('.metric-values').waitFor();
  assert.equal(await panel.getByRole('alert').count(), 0);
}

async function comprobarFiltros(page, base) {
  await page.goto(base + '/dashboard/superadmin/personas');
  const search = page.getByRole('textbox', { name: 'Buscar', exact: true });
  await search.fill('sin-coincidencias-qa-000');
  await page.getByRole('button', { name: 'Buscar', exact: true }).click();
  await page.getByRole('cell', { name: /No se encontraron personas/ }).waitFor();
  await search.fill('');
  const roles = page.getByRole('combobox', { name: 'Rol', exact: true });
  await roles.click();
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Buscar', exact: true }).click();
  await page.locator('.record-pages').waitFor();
  const create = page.getByRole('link', { name: 'Nuevo usuario', exact: true });
  await create.click();
  const dialog = page.getByRole('dialog', { name: 'Gestión de usuario' });
  await dialog.waitFor();
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  await page.waitForFunction(() => document.activeElement?.textContent?.trim() === 'Nuevo usuario');
  await page.goto(base + '/dashboard/reportes');
  await page.locator('#report-from').click();
  await page.getByRole('button', { name: 'Hoy', exact: true }).click();
  assert.match(await page.locator('#report-from').inputValue(), /^\d{4}-\d\d-\d\d$/);
  await page.getByRole('button', { name: 'Consultar', exact: true }).click();
  await page.getByRole('region', { name: 'Resultados del reporte' }).waitFor();
}
async function comprobarAuditoria(page, base, actor) {
  await page.goto(base + '/dashboard/administracion/auditoria');
  await page.getByRole('heading', { name: 'Auditoria', exact: true }).waitFor();
  await page.locator('.sidebar .nav-link[aria-current=page]').filter({ hasText: /^Auditoria$/ }).waitFor();
  await page.getByLabel('Actor (UUID)', { exact: true }).fill(actor);
  await page.getByLabel('Entidad', { exact: true }).fill('cargoinstitucional');
  const filtrar = page.getByRole('button', { name: 'Filtrar', exact: true });
  await filtrar.click();
  await page.getByText('55 eventos · Página 1', { exact: true }).waitFor();
  const lista = page.getByRole('region', { name: 'Eventos registrados' });
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    assert.ok(await lista.evaluate(el => {
      const tarjetas = el.querySelectorAll('article');
      const borde = el.getBoundingClientRect().bottom;
      return tarjetas.length === 50 && el.scrollTop === 0
        && Math.abs(tarjetas[4].getBoundingClientRect().bottom - borde) <= 1
        && tarjetas[5].getBoundingClientRect().top >= borde;
    }), 'El área visible termina con la quinta tarjeta a ' + width + ' px');
  }
  await lista.focus();
  await page.keyboard.press('End');
  await lista.locator('article').nth(54).waitFor({ state: 'attached' });
  await page.keyboard.press('End');
  await page.waitForFunction(() => {
    const el = document.querySelector('.audit-list');
    return el.scrollTop > 0 && el.scrollHeight - el.clientHeight - el.scrollTop <= 1;
  });
  await page.getByLabel('Operación', { exact: true }).fill('CREAR');
  await filtrar.click();
  await page.getByText('5 eventos · Página 1', { exact: true }).waitFor();
  assert.ok(await lista.evaluate(el => el.scrollTop === 0 && el.scrollHeight === el.clientHeight));
  await page.getByLabel('Operación', { exact: true }).fill('SIN_EVENTOS');
  await filtrar.click();
  await page.getByText('No hay eventos para estos filtros.', { exact: true }).waitFor();
}

module.exports = { comprobarNavegacion, comprobarEstados, comprobarFiltros, comprobarAuditoria };
