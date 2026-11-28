import { HttpErrorResponse } from '@angular/common/http';

const identityMessages: Record<string, string> = {
  PasswordMismatch: 'Настоящата парола е неправилна.',
  PasswordTooShort: 'Паролата трябва да съдържа поне 6 символа.',
  PasswordRequiresDigit: 'Паролата трябва да съдържа цифра.',
  PasswordRequiresLower: 'Паролата трябва да съдържа малка буква.',
  PasswordRequiresUpper: 'Паролата трябва да съдържа главна буква.',
  PasswordRequiresNonAlphanumeric: 'Паролата трябва да съдържа специален символ.',
  DuplicateEmail: 'Вече съществува потребител с този имейл адрес.',
  InvalidToken: 'Линкът за възстановяване е невалиден или е изтекъл.',
};

/** Read only expected business errors. Never display raw HTML/text or server failures. */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof HttpErrorResponse)) return fallback;
  switch (error.status) {
    case 0: return 'Няма връзка със сървъра. Проверете връзката си и опитайте отново.';
    case 401: return 'Необходим е вход в системата. Моля, влезте отново.';
    case 403: return 'Нямате права за това действие.';
    case 404: return 'Търсеният запис не е намерен.';
    case 409: return 'Данните са променени. Презаредете страницата и опитайте отново.';
    case 429: return 'Изпратени са твърде много заявки. Моля, опитайте отново по-късно.';
  }
  if (error.status !== 400) return fallback;
  const body: unknown = error.error;
  if (!isRecord(body)) return fallback;
  if (isRecord(body['errors'])) {
    for (const [key, value] of Object.entries(body['errors'])) {
      if (Object.hasOwn(identityMessages, key)) return identityMessages[key];
      if (Array.isArray(value)) {
        const message = value.find(isMessage);
        if (message) return message.trim();
      }
    }
  }
  for (const key of ['detail', 'message']) {
    const value = body[key];
    if (isMessage(value)) return value.trim();
  }
  return fallback;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isMessage(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}
