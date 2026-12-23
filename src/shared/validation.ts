/**
 * Runtime validation helpers shared across frontend forms and backend API routes.
 * No external runtime dependency required in Phase 1.
 */

export interface ValidationResult<T> {
  ok: boolean;
  value?: T;
  errors: Record<string, string>;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SCHOOL_CODE_REGEX = /^[A-Z0-9-]{3,20}$/;

export function isValidUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_REGEX.test(value.trim());
}

export function isValidEmail(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length <= 254 && EMAIL_REGEX.test(value.trim());
}

export function isValidSchoolCode(value: unknown): value is string {
  return typeof value === 'string' && SCHOOL_CODE_REGEX.test(value.trim().toUpperCase());
}

export function sanitizePlainText(value: unknown, maxLength = 200): string {
  if (typeof value !== 'string') {
    return '';
  }
  return value.trim().slice(0, maxLength);
}

export interface SchoolDraftInput {
  name: string;
  code: string;
  region: string;
  contactEmail: string;
}

export function validateSchoolDraft(input: Partial<SchoolDraftInput>): ValidationResult<SchoolDraftInput> {
  const errors: Record<string, string> = {};
  const name = sanitizePlainText(input.name, 120);
  const code = sanitizePlainText(input.code, 20).toUpperCase();
  const region = sanitizePlainText(input.region, 80);
  const contactEmail = sanitizePlainText(input.contactEmail, 254).toLowerCase();

  if (name.length < 3) {
    errors.name = 'Enter a school name of at least 3 characters.';
  }
  if (!isValidSchoolCode(code)) {
    errors.code = 'Use 3 to 20 uppercase letters, numbers, or hyphens.';
  }
  if (region.length < 2) {
    errors.region = 'Select a Ghana administrative region.';
  }
  if (!isValidEmail(contactEmail)) {
    errors.contactEmail = 'Enter a valid administrative email address.';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: { name, code, region, contactEmail },
    errors: {},
  };
}
