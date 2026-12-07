import { Component, DestroyRef, computed, effect, inject, input, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { DomSanitizer } from '@angular/platform-browser';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EpubBook, chapterDocument, isReadableBook } from './epub-document';

@Component({
  selector: 'sl-epub-viewer',
  standalone: true,
  templateUrl: './epub-viewer.html',
  styleUrl: './epub-viewer.scss',
})
export class EpubViewer {
  readonly url = input.required<string>();
  private readonly http = inject(HttpClient);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly destroyRef = inject(DestroyRef);
  readonly book = signal<EpubBook | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly index = signal(0);
  readonly fontSize = signal(100);
  readonly chapter = computed(() => this.book()?.chapters[this.index()] ?? null);
  readonly document = computed(() => {
    const chapter = this.chapter();
    return chapter ? this.sanitizer.bypassSecurityTrustHtml(chapterDocument(chapter, this.fontSize())) : null;
  });

  constructor() {
    effect(onCleanup => {
      this.book.set(null); this.loading.set(true); this.error.set(null); this.index.set(0);
      const subscription = this.http.get<unknown>(this.url()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: value => {
          if (!isReadableBook(value)) this.error.set('Книгата няма валидно съдържание за четене.');
          else this.book.set(value);
          this.loading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.error.set(error.status === 401 || error.status === 403 ? 'Нямате достъп до тази книга. Влезте с подходящ профил.' : error.status === 404 ? 'Книгата не е достъпна или не е одобрена.' : 'Книгата не може да се отвори. Файлът може да е повреден или неподдържан.');
          this.loading.set(false);
        },
      });
      onCleanup(() => subscription.unsubscribe());
    });
    // No object URLs, external listeners or renderer workers. Angular removes the sandbox on navigation.
    this.destroyRef.onDestroy(() => this.book.set(null));
  }
  selectChapter(value: string): void {
    const index = Number(value);
    if (Number.isInteger(index) && index >= 0 && index < (this.book()?.chapters.length ?? 0)) this.index.set(index);
  }
  move(direction: number): void { this.selectChapter(String(this.index() + direction)); }
  resizeText(direction: number): void { this.fontSize.update(size => Math.max(80, Math.min(180, size + direction * 10))); }
}
