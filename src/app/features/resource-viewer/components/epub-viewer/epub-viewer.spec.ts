import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { EpubViewer } from './epub-viewer';
import { chapterDocument, isReadableBook } from './epub-document';

const book = { title: 'Книга', chapters: [{ title: 'Първа глава', html: '<h1>Първа</h1><p>Кирилица</p><img src="data:image/png;base64,abc" />' }, { title: 'Втора глава', html: '<p>Втора</p>' }] };

describe('EPUB isolated reader', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [EpubViewer], providers: [provideHttpClient(), provideHttpClientTesting()] }));
  it('renders only into an opaque-origin, scriptless iframe with restrictive CSP', () => {
    const fixture = TestBed.createComponent(EpubViewer); fixture.componentRef.setInput('url', '/test-book'); fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne('/test-book').flush(book); fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement; const frame = root.querySelector('iframe')!;
    expect(frame.getAttribute('sandbox')).toBe('');
    expect(frame.srcdoc).toContain("default-src 'none'");
    expect(frame.srcdoc).toContain("script-src 'none'");
    expect(frame.srcdoc).toContain("connect-src 'none'");
    expect(frame.srcdoc).toContain('img-src data:');
    expect(root.querySelector('h1')).toBeNull();
    expect(root.querySelector('details')?.open).toBe(false);
    fixture.destroy(); TestBed.inject(HttpTestingController).verify();
  });
  it('changes chapters and text size with bounded controls', () => {
    const fixture = TestBed.createComponent(EpubViewer); fixture.componentRef.setInput('url', '/test-book'); fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne('/test-book').flush(book); fixture.detectChanges();
    const reader = fixture.componentInstance;
    reader.move(1); expect(reader.chapter()?.title).toBe('Втора глава');
    reader.move(1); expect(reader.index()).toBe(1);
    reader.selectChapter('0'); expect(reader.index()).toBe(0);
    for (let i = 0; i < 20; i++) reader.resizeText(1);
    expect(reader.fontSize()).toBe(180);
    for (let i = 0; i < 20; i++) reader.resizeText(-1);
    expect(reader.fontSize()).toBe(80);
    fixture.destroy();
  });
  it.each([401, 403, 404, 400])('shows a controlled state for HTTP %s', status => {
    const fixture = TestBed.createComponent(EpubViewer); fixture.componentRef.setInput('url', '/test-book'); fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne('/test-book').flush({}, { status, statusText: 'error' }); fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('iframe')).toBeNull(); fixture.destroy();
  });
  it('rejects malformed or empty book responses and escapes title metadata', () => {
    expect(isReadableBook({ title: 'Книга', chapters: [] })).toBe(false);
    expect(isReadableBook({ title: 'Книга', chapters: [{ title: 'x', html: 3 }] })).toBe(false);
    const doc = chapterDocument({ title: '</title><script>alert(1)</script>', html: '<p>Четене</p>' }, 999);
    expect(doc).toContain('&lt;/title&gt;'); expect(doc).toContain('font-size:180%');
  });
  it('cancels the protected request when leaving the reader', () => {
    const fixture = TestBed.createComponent(EpubViewer); fixture.componentRef.setInput('url', '/test-book'); fixture.detectChanges();
    const request = TestBed.inject(HttpTestingController).expectOne('/test-book'); fixture.destroy(); expect(request.cancelled).toBe(true);
  });
});
