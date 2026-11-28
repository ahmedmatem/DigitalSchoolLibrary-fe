import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { throwError } from 'rxjs';
import { AuthStateService } from '../../../../core/auth/services/auth-state.service';
import { ChangePasswordPage } from './change-password-page';

describe('ChangePasswordPage server failures', () => {
  it.each([
    [400, { errors: { PasswordMismatch: ['Incorrect password.'] }, detail: 'Невалидни данни.' }, 'Настоящата парола е неправилна.'],
    [500, { detail: 'password=secret; stack trace' }, 'Паролата не може да бъде променена. Моля, опитайте отново.'],
  ])('shows a safe inline message and clears loading for HTTP %s', async (status, body, message) => {
    await TestBed.configureTestingModule({
      imports: [ChangePasswordPage],
      providers: [provideRouter([]), {
        provide: AuthStateService,
        useValue: { changePassword: () => throwError(() => new HttpErrorResponse({ status, error: body })) },
      }],
    }).compileComponents();
    const fixture = TestBed.createComponent(ChangePasswordPage);
    const page = fixture.componentInstance;
    page.form.setValue({ currentPassword: 'old123', newPassword: 'newpass1', confirmNewPassword: 'newpass1' });

    page.submit();
    fixture.detectChanges();

    expect(page.submitting()).toBe(false);
    expect(page.serverError()).toBe(message);
    expect(fixture.nativeElement.textContent).toContain(message);
    expect(fixture.nativeElement.textContent).not.toContain('secret');
  });
});
