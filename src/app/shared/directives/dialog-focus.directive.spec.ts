import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DialogFocusDirective } from './dialog-focus.directive';

@Component({
  imports: [DialogFocusDirective],
  template: `
    <button id="opener" (click)="open.set(true)">Отвори</button>
    <div id="already-inert"></div>
    @if (open()) {
      <section role="dialog" aria-label="Тест" slDialogFocus (slDialogEscape)="close()">
        <button id="first" [disabled]="disabled()">Отказ</button>
        <input aria-label="Парола" [disabled]="disabled()" />
        <button id="last" [disabled]="disabled()">Потвърди</button>
      </section>
    }
  `,
})
class TestDialog {
  readonly open = signal(false);
  readonly disabled = signal(false);
  readonly busy = signal(false);
  close(): void { if (!this.busy()) this.open.set(false); }
}

describe('DialogFocusDirective', () => {
  async function setup() {
    const fixture = TestBed.createComponent(TestDialog);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const opener = root.querySelector<HTMLButtonElement>('#opener')!;
    const inert = root.querySelector<HTMLElement>('#already-inert')!;
    inert.inert = true;
    opener.focus();
    opener.click();
    fixture.detectChanges();
    await fixture.whenStable();
    return { fixture, root, opener, inert };
  }

  it('moves focus inside and makes background content inert', async () => {
    const { root, opener } = await setup();
    expect(document.activeElement).toBe(root.querySelector('#first'));
    expect(opener.inert).toBe(true);
  });

  it('wraps Tab and Shift+Tab within the panel', async () => {
    const { root } = await setup();
    const first = root.querySelector<HTMLButtonElement>('#first')!;
    const last = root.querySelector<HTMLButtonElement>('#last')!;
    last.focus();
    last.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(first);
    first.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(last);
  });

  it('closes on Escape, restores focus and preserves existing inert state', async () => {
    const { fixture, root, opener, inert } = await setup();
    root.querySelector('#first')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(root.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(opener);
    expect(opener.inert).toBe(false);
    expect(inert.inert).toBe(true);
  });

  it('respects the existing processing close guard', async () => {
    const { fixture, root } = await setup();
    fixture.componentInstance.busy.set(true);
    root.querySelector('#first')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(root.querySelector('[role="dialog"]')).not.toBeNull();
  });

  it('keeps focus on the panel when all controls become disabled', async () => {
    const { fixture, root } = await setup();
    fixture.componentInstance.disabled.set(true);
    fixture.detectChanges();
    const panel = root.querySelector<HTMLElement>('[role="dialog"]')!;
    panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(panel);
  });
});
