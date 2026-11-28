import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import { AppShell } from './app-shell';

@Component({ template: '<h1>Първа страница</h1>' })
class FirstPage {}
@Component({ template: '<h1>Втора страница</h1>' })
class SecondPage {}
@Component({ template: '<p>Съдържание без заглавие</p>' })
class HeadinglessPage {}

describe('AppShell route accessibility', () => {
  it('updates the title and moves focus on subsequent navigation, with a main fallback', async () => {
    await TestBed.configureTestingModule({
      imports: [AppShell],
      providers: [provideHttpClient(), provideRouter([
        { path: 'first', component: FirstPage },
        { path: 'second', component: SecondPage },
        { path: 'headingless', component: HeadinglessPage },
      ])],
    }).compileComponents();
    const fixture = TestBed.createComponent(AppShell);
    const router = TestBed.inject(Router);
    fixture.detectChanges();
    await router.navigateByUrl('/first');
    await fixture.whenStable();
    expect(document.title).toBe('Първа страница | Дигитална училищна библиотека');
    expect(document.activeElement).not.toBe(fixture.nativeElement.querySelector('h1'));

    await router.navigateByUrl('/second');
    await fixture.whenStable();
    const heading = fixture.nativeElement.querySelector('h1') as HTMLElement;
    expect(document.title).toBe('Втора страница | Дигитална училищна библиотека');
    expect(document.activeElement).toBe(heading);
    expect(heading.tabIndex).toBe(-1);

    await router.navigateByUrl('/headingless');
    await fixture.whenStable();
    expect(document.title).toBe('Дигитална училищна библиотека');
    expect(document.activeElement).toBe(fixture.nativeElement.querySelector('main'));
  });
});
