import { HttpErrorResponse } from '@angular/common/http';
import { getApiErrorMessage } from './api-error.util';

describe('getApiErrorMessage', () => {
  const fallback = 'Операцията не беше успешна.';
  const response = (status: number, error: unknown) => new HttpErrorResponse({ status, error });

  it.each([0, 401, 403, 404, 409, 429])('provides a Bulgarian message for status %s without reflecting response data', status => {
    const message = getApiErrorMessage(response(status, { detail: 'token=secret; stack trace' }), fallback);
    expect(message).not.toBe(fallback);
    expect(message).toMatch(/[А-Яа-я]/);
    expect(message).not.toContain('secret');
  });

  it.each([500, 502, 503, 504])('hides server diagnostics for %s', status => {
    expect(getApiErrorMessage(response(status, { detail: 'password=secret', errors: { general: ['SQL stack trace'] } }), fallback)).toBe(fallback);
  });

  it('prefers field validation errors to a generic problem detail', () => {
    expect(getApiErrorMessage(response(400, {
      errors: { Title: ['Заглавието е задължително.'] }, detail: 'Невалидни данни.',
    }), fallback)).toBe('Заглавието е задължително.');
  });

  it('translates Identity password errors instead of showing their English text', () => {
    expect(getApiErrorMessage(response(400, { errors: { PasswordMismatch: ['Incorrect password.'] } }), fallback))
      .toBe('Настоящата парола е неправилна.');
  });

  it.each([
    [{ detail: 'Изберете валидна категория.' }, 'Изберете валидна категория.'],
    [{ message: 'Невалидни данни.' }, 'Невалидни данни.'],
  ])('reads supported business payloads', (body, expected) => {
    expect(getApiErrorMessage(response(400, body), fallback)).toBe(expected);
  });

  it.each([null, '<html>internal error</html>', { errors: [] }, { errors: { Title: [null, 12, {}] } }, { detail: {} }, { detail: '   ' }])
    ('handles malformed responses without exposing raw data', body => {
      expect(getApiErrorMessage(response(400, body), fallback)).toBe(fallback);
    });

  it('does not treat inherited object properties as Identity messages', () => {
    expect(getApiErrorMessage(response(400, { errors: { constructor: [] } }), fallback)).toBe(fallback);
  });

  it('handles non-HTTP errors safely', () => {
    expect(getApiErrorMessage(new Error('technical diagnostics'), fallback)).toBe(fallback);
  });
});
