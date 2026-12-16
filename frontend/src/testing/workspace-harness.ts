import { DebugElement, Type } from '@angular/core';
import { By } from '@angular/platform-browser';
import { RouterOutlet } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

/** La navegación real conserva el layout mientras el outlet interior cambia de pantalla. */
export class WorkspaceHarness {
  private constructor(private readonly root: RouterTestingHarness) {}
  static async create(initialUrl?: string) {
    return new WorkspaceHarness(await RouterTestingHarness.create(initialUrl));
  }
  get fixture() {
    return this.root.fixture;
  }
  get routeNativeElement() {
    return this.root.routeNativeElement;
  }
  get routeDebugElement(): DebugElement | null {
    const root = this.root.routeDebugElement;
    if (!root) return null;
    const outlets = root.queryAll(By.directive(RouterOutlet));
    for (const outlet of outlets.reverse()) {
      const directive = outlet.injector.get(RouterOutlet);
      if (directive.isActivated)
        return root.query(By.directive(directive.component.constructor as Type<unknown>));
    }
    return root;
  }
  async navigateByUrl<T>(url: string, type: Type<T>): Promise<T>;
  async navigateByUrl(url: string): Promise<unknown>;
  async navigateByUrl<T>(url: string, type?: Type<T>): Promise<unknown> {
    const parent = await this.root.navigateByUrl(url);
    if (!type || parent instanceof type) return parent;
    const element = this.root.routeDebugElement?.query(By.directive(type));
    if (!element) throw new Error('La URL ' + url + ' no activó ' + type.name);
    return element.componentInstance;
  }
}
