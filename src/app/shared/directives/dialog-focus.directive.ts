import { DOCUMENT } from '@angular/common';
import { AfterViewInit, Directive, ElementRef, HostListener, OnDestroy, inject, output } from '@angular/core';

/** Keyboard/focus behavior for the existing conditional modal panels. */
@Directive({ selector: '[slDialogFocus]' })
export class DialogFocusDirective implements AfterViewInit, OnDestroy {
  readonly slDialogEscape = output<void>();
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  private readonly previous = this.document.activeElement as HTMLElement | null;
  private readonly inertSiblings: HTMLElement[] = [];
  private destroyed = false;
  private previousOverflow = '';

  ngAfterViewInit(): void {
    this.host.tabIndex = -1;
    this.previousOverflow = this.document.body.style.overflow;
    this.document.body.style.overflow = 'hidden';
    // Inert only siblings along this panel's ancestor path, preserving prior state.
    let current: HTMLElement = this.host;
    while (current.parentElement) {
      for (const sibling of Array.from(current.parentElement.children)) {
        if (sibling !== current && sibling instanceof HTMLElement && !sibling.inert) {
          sibling.inert = true;
          this.inertSiblings.push(sibling);
        }
      }
      current = current.parentElement;
      if (current === this.document.body) break;
    }
    queueMicrotask(() => {
      if (!this.destroyed) (this.controls()[0] ?? this.host).focus();
    });
  }

  @HostListener('document:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (!this.host.isConnected || this.host.closest('[inert]')) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.slDialogEscape.emit();
    } else if (event.key === 'Tab') {
      const controls = this.controls();
      const first = controls[0];
      const last = controls.at(-1);
      if (!first) {
        event.preventDefault();
        this.host.focus();
      } else if (!this.host.contains(this.document.activeElement)) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && (this.document.activeElement === first || this.document.activeElement === this.host)) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && (this.document.activeElement === last || this.document.activeElement === this.host)) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  private controls(): HTMLElement[] {
    return Array.from(this.host.querySelectorAll<HTMLElement>(
      'button, a[href], input, select, textarea, [tabindex]'
    )).filter(element => element.tabIndex >= 0 && !element.matches(':disabled, [hidden]') &&
      !element.closest('[hidden], [inert]') && this.document.defaultView?.getComputedStyle(element).display !== 'none');
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    for (const sibling of this.inertSiblings) sibling.inert = false;
    this.document.body.style.overflow = this.previousOverflow;
    if (this.previous?.isConnected) this.previous.focus({ preventScroll: true });
  }
}
