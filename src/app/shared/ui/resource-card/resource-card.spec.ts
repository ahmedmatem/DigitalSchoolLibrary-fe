import { TestBed } from '@angular/core/testing';
import { ResourceCard } from './resource-card';

describe('ResourceCard keyboard actions', () => {
  it('uses separate native controls for open and bookmark, without bubbling Enter navigation', () => {
    const fixture = TestBed.createComponent(ResourceCard);
    fixture.componentRef.setInput('resource', { id: 'test', title: 'Учебен материал', subject: 'Математика', resourceType: 'PDF', createdAt: '', isSaved: false });
    fixture.detectChanges();
    const opened = vi.fn();
    const saved = vi.fn();
    fixture.componentInstance.openResource.subscribe(opened);
    fixture.componentInstance.savedChange.subscribe(saved);
    const root = fixture.nativeElement as HTMLElement;
    const bookmark = root.querySelector<HTMLButtonElement>('sl-icon-button button')!;

    bookmark.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    bookmark.click();

    expect(saved).toHaveBeenCalledWith(true);
    expect(opened).not.toHaveBeenCalled();
    expect(bookmark.getAttribute('aria-label')).toContain('Учебен материал');
    root.querySelector<HTMLButtonElement>('.resource-card__open')!.click();
    expect(opened).toHaveBeenCalledWith('test');
  });
});
