import { expect, test } from 'bun:test';
import { googleHostedDomainHint, isEmailAllowed } from './email-policy';

const staff = { allowedEmailDomains: ['lomi.africa'], allowedEmails: [] };

test('accepts the staff domain regardless of case and whitespace', () => {
  expect(isEmailAllowed(staff, 'babacar@lomi.africa')).toBe(true);
  expect(isEmailAllowed(staff, ' Babacar@LOMI.Africa ')).toBe(true);
});

test('rejects other domains, lookalikes and malformed emails', () => {
  for (const email of [
    'a@gmail.com',
    'a@evil.lomi.africa',
    'a@lomi.africa.evil.com',
    'a@notlomi.africa',
    'lomi.africa',
    '@lomi.africa',
    '',
    null,
    undefined,
  ]) {
    expect(isEmailAllowed(staff, email)).toBe(false);
  }
});

test('a quoted local part cannot smuggle another domain past the check', () => {
  expect(isEmailAllowed(staff, '"x@lomi.africa"@evil.com')).toBe(false);
});

test('ALLOWED_EMAILS overrides the domain rule when set', () => {
  const policy = {
    allowedEmailDomains: ['lomi.africa'],
    allowedEmails: ['boss@lomi.africa'],
  };
  expect(isEmailAllowed(policy, 'BOSS@lomi.africa')).toBe(true);
  expect(isEmailAllowed(policy, 'other@lomi.africa')).toBe(false);
});

test('no domains and no emails means unrestricted', () => {
  const open = { allowedEmailDomains: [], allowedEmails: [] };
  expect(isEmailAllowed(open, 'anyone@example.com')).toBe(true);
});

test('hd hint only for a single allowed domain without an email list', () => {
  expect(googleHostedDomainHint(staff)).toBe('lomi.africa');
  expect(
    googleHostedDomainHint({ ...staff, allowedEmails: ['a@lomi.africa'] })
  ).toBeUndefined();
  expect(
    googleHostedDomainHint({
      allowedEmailDomains: ['a.com', 'b.com'],
      allowedEmails: [],
    })
  ).toBeUndefined();
});
