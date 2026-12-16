const assert = require('node:assert/strict');

const nombre = (rol) => 'Cuestionario de jornada ' + rol;
const pregunta = '¿Pudiste organizar las tareas de tu jornada?';

async function crearInstrumento(page, base, rol, medir) {
  const catalogo = base + '/dashboard/' + rol + '/evaluaciones/instrumentos';
  const boton = (name) => page.getByRole('button', { name, exact: true });
  const formulario = page.locator('.inline-editor:visible');
  const campo = (name) => formulario.getByLabel(name + ' *', { exact: true });
  await page.goto(catalogo);
  await boton('Nuevo instrumento').click();
  const dialogo = page.getByRole('dialog', { name: 'Nuevo instrumento' });
  await dialogo.getByLabel('Código', { exact: false }).fill('QA-EDITOR-' + rol);
  await dialogo.getByLabel('Nombre', { exact: false }).fill(nombre(rol));
  await boton('Crear y configurar').click();
  await page.waitForURL(catalogo + '/*/configurar');
  const editor = page.url();
  await page.getByRole('heading', { level: 1, name: nombre(rol) }).waitFor();
  await boton('Crear escala').click();
  const escala = 'Frecuencia de jornada ' + rol;
  await campo('Nombre').fill(escala);
  await boton('Guardar').click();
  await campo('Etiqueta').fill('Nunca');
  await campo('Valor').fill('0');
  await boton('Guardar y añadir otra').click();
  await page.getByRole('cell', { name: 'Nunca', exact: true }).waitFor();
  assert.equal(await campo('Orden').inputValue(), '2');
  await campo('Etiqueta').fill('Siempre');
  await campo('Valor').fill('1');
  await boton('Guardar').click();
  await page.getByRole('cell', { name: 'Siempre', exact: true }).waitFor();

  await boton('Preguntas').click();
  await boton('Pegar preguntas').click();
  const texto = campo('Preguntas (una por línea)');
  await texto.fill(pregunta + '\n¿Tuviste tiempo para una pausa?');
  const selectorEscala = formulario.getByRole('combobox', {
    name: 'Escala de respuesta *',
    exact: true,
  });
  assert.equal(
    await selectorEscala.evaluate((el) => el.selectedOptions[0].textContent.trim()),
    escala,
  );
  await boton('Rangos').click();
  await boton('Crear rango').click();
  await campo('Nombre').fill('Rango de prueba');
  await campo('Puntaje máximo').fill('2');
  await boton('Guardar').click();
  await page.getByRole('cell', { name: 'Rango de prueba', exact: true }).waitFor();
  await boton('Preguntas').click();
  assert.ok((await texto.inputValue()).includes(pregunta));
  await medir('editor-preguntas', true, rol === 'admin');
  await boton('Guardar preguntas').click();
  await page.getByText('2 preguntas guardadas.', { exact: true }).waitFor();
  await page.getByRole('cell', { name: pregunta, exact: true }).waitFor();
  assert.equal(page.url(), editor);

  await page.getByRole('link', { name: 'Volver a instrumentos' }).click();
  const fila = page.getByRole('row').filter({ hasText: nombre(rol) });
  await fila.getByRole('link', { name: 'Configurar contenido' }).click();
  await page.waitForURL(editor);
  await page.reload();
  await boton('Preguntas').click();
  await page.getByRole('cell', { name: pregunta, exact: true }).waitFor();
  assert.equal(await page.getByRole('cell', { name: /ESCALA/ }).count(), 2);
}

async function asignarInstrumento(page, base, trabajador) {
  await page.goto(base + '/dashboard/psicologo/trabajadores/' + trabajador + '/instrumentos');
  await page
    .getByRole('combobox', { name: 'Instrumento', exact: true })
    .selectOption({ label: nombre('admin') + ' · 1.0' });
  await page.getByRole('button', { name: 'Asignar', exact: true }).click();
  await page.getByText('Instrumento asignado.', { exact: true }).waitFor();
}

async function abrirInstrumentoAsignado(page, base) {
  await page.goto(base + '/dashboard/trabajador/instrumentos');
  const asignacion = page.getByRole('article').filter({ hasText: nombre('admin') });
  await asignacion.getByRole('link', { name: 'Responder', exact: true }).click();
  await page.getByRole('button', { name: 'Comenzar evaluación', exact: true }).click();
  const enunciado = page.getByRole('group', { name: /Pudiste organizar las tareas de tu jornada/ });
  await enunciado.getByRole('radio', { name: 'Siempre', exact: true }).waitFor();
}

module.exports = { crearInstrumento, asignarInstrumento, abrirInstrumentoAsignado };
