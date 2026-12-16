import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { API_URL } from '../../../../core/auth/api-url';
import { Instruments } from './instruments';
import { Instrument } from './instruments.models';
import { SUPERADMIN_ROUTES } from '../../superadmin.routes';

const base = '/api/superadmin/instruments/';
const item: Instrument = {
  id: '00000000-0000-0000-0000-000000000003',
  codigo: 'TEST-A',
  nombre: 'Instrumento ficticio',
  version: '1.0',
  descripcion: 'Descripción',
  instrucciones: 'Primera línea\nSegunda línea',
  es_inicial: true,
  activo: true,
  creado_en: '2026-09-21T10:00:00Z',
  actualizado_en: '2026-09-21T10:00:00Z',
};
const page = (results = [item], count = results.length, page = 1) => ({
  results,
  count,
  page,
  page_size: 20,
});

describe('Instrumentos T25-A', () => {
  let http: HttpTestingController;
  let fixture: ComponentFixture<Instruments>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: API_URL, useValue: '/api' },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Instruments);
    fixture.detectChanges();
  });
  afterEach(() => {
    http.verify();
    vi.restoreAllMocks();
  });

  function load(results = [item]) {
    const request = http.expectOne((r) => r.url === base);
    request.flush(page(results));
    fixture.detectChanges();
    return request;
  }
  function button(text: string): HTMLButtonElement {
    return Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.trim() === text)!;
  }
  function dialog(): HTMLElement {
    return fixture.nativeElement.querySelector('[role="dialog"]');
  }
  function input(name: string, value: string) {
    const el = fixture.nativeElement.querySelector(
      `[formcontrolname="${name}"]`,
    ) as HTMLInputElement;
    el.value = value;
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function submit() {
    dialog()
      .querySelector('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  }

  it('lista metadatos y publica una sola ruta protegida por el padre Superadmin', () => {
    load();
    expect(fixture.nativeElement.textContent).toContain('Instrumento ficticio');
    expect(fixture.nativeElement.textContent).toContain('TEST-A');
    expect(button('Ver')).toBeTruthy();
    expect(button('Editar')).toBeTruthy();
    expect(button('Desactivar')).toBeTruthy();
    expect(button('Eliminar')).toBeUndefined();
    expect(SUPERADMIN_ROUTES.filter((r) => r.path === 'evaluaciones/instrumentos')).toHaveLength(1);
  });
  it('aplica búsqueda y filtros con paginación conservando los filtros aplicados', () => {
    load();
    const vm = fixture.componentInstance.vm;
    vm.filters.patchValue({ search: ' TEST ', activo: 'false', es_inicial: 'true' });
    vm.search();
    const filtered = http.expectOne((r) => r.url === base);
    expect(filtered.request.params.get('search')).toBe('TEST');
    expect(filtered.request.params.get('activo')).toBe('false');
    expect(filtered.request.params.get('es_inicial')).toBe('true');
    expect(filtered.request.params.get('page')).toBe('1');
    filtered.flush(page([item], 21));
    vm.filters.controls.search.setValue('sin aplicar');
    vm.goTo(2);
    const second = http.expectOne((r) => r.url === base);
    expect(second.request.params.get('search')).toBe('TEST');
    expect(second.request.params.get('page')).toBe('2');
    second.flush(page([item], 21, 2));
  });
  it('crea desde el modal, impide doble envío y recarga al guardar', async () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    load([]);
    const trigger = button('Nuevo instrumento');
    trigger.focus();
    trigger.click();
    await fixture.whenStable();
    expect(dialog()).not.toBeNull();
    input('codigo', '  TEST-B ');
    input('nombre', 'Nuevo instrumento de prueba');
    submit();
    submit();
    const request = http.expectOne(base);
    expect(request.request.method).toBe('POST');
    expect(request.request.body.codigo).toBe('TEST-B');
    expect(request.request.body.version).toBe('1.0');
    for (const key of ['id', 'activo', 'creado_en', 'actualizado_en'])
      expect(request.request.body).not.toHaveProperty(key);
    fixture.componentInstance.close();
    expect(fixture.componentInstance.vm.mode()).toBe('create');
    request.flush(item);
    expect(navigate).toHaveBeenCalledExactlyOnceWith([
      '/dashboard/superadmin/evaluaciones/instrumentos',
      item.id,
      'configurar',
    ]);
    load();
    await fixture.whenStable();
    expect(dialog()).toBeNull();
    expect(document.activeElement).toBe(trigger);
    expect(fixture.nativeElement.textContent).toContain('Instrumento guardado.');
  });
  it('permite solo crear y retomar la configuración desde el catálogo', async () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate');
    load([]);
    button('Nuevo instrumento').click();
    await fixture.whenStable();
    input('codigo', 'TEST-A');
    input('nombre', item.nombre);
    button('Solo crear').click();
    http.expectOne(base).flush(item);
    load();
    await fixture.whenStable();
    expect(navigate).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('a').getAttribute('href')).toBe(
      '/dashboard/superadmin/evaluaciones/instrumentos/' + item.id + '/configurar',
    );
  });
  it('bloquea campos vacíos, espacios y longitudes excesivas antes del HTTP', async () => {
    load();
    button('Nuevo instrumento').click();
    await fixture.whenStable();
    input('codigo', '   ');
    input('nombre', '');
    input('version', '');
    submit();
    await fixture.whenStable();
    http.expectNone(base);
    expect(dialog().textContent).toContain('Este campo es obligatorio');
    const vm = fixture.componentInstance.vm;
    vm.form.patchValue({
      codigo: 'x'.repeat(51),
      nombre: 'x'.repeat(201),
      version: 'x'.repeat(51),
    });
    vm.save();
    expect(vm.form.invalid).toBe(true);
    http.expectNone(base);
  });
  it('mantiene abierto el modal y muestra colisiones del backend junto a versión', async () => {
    load();
    button('Nuevo instrumento').click();
    await fixture.whenStable();
    input('codigo', 'TEST-A');
    input('nombre', 'Duplicado');
    submit();
    http
      .expectOne(base)
      .flush(
        { version: ['Ya existe un instrumento con este código y versión.'] },
        { status: 400, statusText: 'Bad Request' },
      );
    await fixture.whenStable();
    expect(dialog()).not.toBeNull();
    expect(dialog().querySelector('#version-error')?.textContent).toContain('Ya existe');
    expect(fixture.componentInstance.vm.saving()).toBe(false);
    input('version', '2.0');
    expect(fixture.componentInstance.vm.form.controls.version.valid).toBe(true);
  });
  it('consulta detalle y pasa a edición en el mismo modal usando PATCH', async () => {
    load();
    button('Ver').click();
    http.expectOne(base + '00000000-0000-0000-0000-000000000003/').flush(item);
    await fixture.whenStable();
    expect(dialog()).not.toBeNull();
    expect(dialog().textContent).toContain('Primera línea');
    expect(dialog().textContent).toContain('Descripción');
    button('Editar instrumento').click();
    http.expectOne(base + '00000000-0000-0000-0000-000000000003/').flush(item);
    await fixture.whenStable();
    input('nombre', 'Nombre editado');
    submit();
    const request = http.expectOne(base + '00000000-0000-0000-0000-000000000003/');
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body.nombre).toBe('Nombre editado');
    expect(request.request.body.es_inicial).toBe(true);
    expect(request.request.body).not.toHaveProperty('activo');
    request.flush({ ...item, nombre: 'Nombre editado' });
    load();
    await fixture.whenStable();
    expect(dialog()).toBeNull();
  });
  it('activa y desactiva mediante acciones sin DELETE, conservando filtros', () => {
    load();
    const vm = fixture.componentInstance.vm;
    vm.filters.controls.activo.setValue('true');
    vm.search();
    load();
    vm.toggle(item);
    vm.toggle(item);
    const request = http.expectOne(base + '00000000-0000-0000-0000-000000000003/deactivate/');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({});
    request.flush({ ...item, activo: false });
    const reload = load([]);
    expect(reload.request.params.get('activo')).toBe('true');
    vm.toggle({ ...item, activo: false });
    http.expectOne(base + '00000000-0000-0000-0000-000000000003/activate/').flush(item);
    load();
    expect(vm.notice()).toContain('activado');
  });
  it('recupera errores de listado, detalle y acción sin perder el registro', async () => {
    http.expectOne((r) => r.url === base).flush({}, { status: 500, statusText: 'Error' });
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('No se pudo completar');
    button('Reintentar').click();
    load();
    button('Ver').click();
    http
      .expectOne(base + '00000000-0000-0000-0000-000000000003/')
      .flush({}, { status: 404, statusText: 'Not Found' });
    await fixture.whenStable();
    expect(dialog().textContent).toContain('no existe');
    fixture.componentInstance.close();
    await fixture.whenStable();
    fixture.componentInstance.vm.toggle(item);
    http
      .expectOne(base + '00000000-0000-0000-0000-000000000003/deactivate/')
      .flush({}, { status: 403, statusText: 'Forbidden' });
    await fixture.whenStable();
    expect(fixture.componentInstance.vm.busy()).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('No tienes acceso');
    expect(fixture.componentInstance.vm.page()?.results[0].activo).toBe(true);
  });
  it('cancela lecturas obsoletas al cerrar modal o reemplazar búsqueda', async () => {
    load();
    const vm = fixture.componentInstance.vm;
    vm.open('edit', item);
    const detail = http.expectOne(base + '00000000-0000-0000-0000-000000000003/');
    await fixture.whenStable();
    dialog().querySelector<HTMLButtonElement>('button[aria-label="Cerrar modal"]')!.click();
    expect(detail.cancelled).toBe(true);
    await fixture.whenStable();
    expect(dialog()).toBeNull();
    vm.search();
    const old = http.expectOne((r) => r.url === base);
    vm.search();
    expect(old.cancelled).toBe(true);
    load();
  });
  it('retrocede de página si se desactiva el último resultado del filtro', async () => {
    load();
    const vm = fixture.componentInstance.vm;
    vm.goTo(2);
    http.expectOne((r) => r.url === base).flush(page([item], 21, 2));
    vm.toggle(item);
    http
      .expectOne(base + '00000000-0000-0000-0000-000000000003/deactivate/')
      .flush({ ...item, activo: false });
    http.expectOne((r) => r.url === base).flush(page([], 20, 2));
    await fixture.whenStable();
    const request = http.expectOne((r) => r.url === base);
    expect(request.request.params.get('page')).toBe('1');
    request.flush(page([item], 20));
  });
});
