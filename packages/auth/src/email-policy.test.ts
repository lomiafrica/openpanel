import { describe, expect, it } from 'vitest';
import {
  getAuthPolicy,
  googleHostedDomainHint,
  isEmailAllowed,
} from './email-policy';

const staff = getAuthPolicy({});

describe('getAuthPolicy', () => {
  it('defaults to lomi.africa with password and GitHub left on', () => {
    expect(staff).toEqual({
      allowedEmailDomains: ['lomi.africa'],
      allowedEmails: [],
      disablePasswordAuth: false,
      disableGithubAuth: false,
    });
  });

  it('reads lists case-insensitively and the two flags as true/1', () => {
    expect(
      getAuthPolicy({
        ALLOWED_EMAIL_DOMAINS: ' @Lomi.Africa, example.org ',
        ALLOWED_EMAILS: 'Babacar@Lomi.Africa, hachim@lomi.africa',
        DISABLE_PASSWORD_AUTH: 'true',
        DISABLE_GITHUB_AUTH: '1',
      })
    ).toEqual({
      allowedEmailDomains: ['lomi.africa', 'example.org'],
      allowedEmails: ['babacar@lomi.africa', 'hachim@lomi.africa'],
      disablePasswordAuth: true,
      disableGithubAuth: true,
    });
  });

  it('treats a blank domain list as the default and * as no domain rule', () => {
    expect(
      getAuthPolicy({ ALLOWED_EMAIL_DOMAINS: '  ' }).allowedEmailDomains
    ).toEqual(['lomi.africa']);
    expect(
      getAuthPolicy({ ALLOWED_EMAIL_DOMAINS: '*' }).allowedEmailDomains
    ).toEqual([]);
  });

  it('leaves the flags off for anything but true/1', () => {
    const policy = getAuthPolicy({
      DISABLE_PASSWORD_AUTH: 'false',
      DISABLE_GITHUB_AUTH: 'yes',
    });
    expect(policy.disablePasswordAuth).toBe(false);
    expect(policy.disableGithubAuth).toBe(false);
  });
});

describe('isEmailAllowed', () => {
  it('accepts the staff domain regardless of case and whitespace', () => {
    expect(isEmailAllowed('babacar@lomi.africa', staff)).toBe(true);
    expect(isEmailAllowed(' Babacar@LOMI.Africa ', staff)).toBe(true);
  });

  it('rejects other domains, lookalikes and malformed emails', () => {
    for (const email of [
      'a@gmail.com',
      'a@evil.lomi.africa',
      'a@lomi.africa.evil.com',
      'a@notlomi.africa',
      '"x@lomi.africa"@evil.com',
      'lomi.africa',
      '@lomi.africa',
      '',
      null,
      undefined,
    ]) {
      expect(isEmailAllowed(email, staff)).toBe(false);
    }
  });

  it('ALLOWED_EMAILS replaces the domain rule', () => {
    const policy = getAuthPolicy({
      ALLOWED_EMAILS:
        'babacar@lomi.africa,hachim@lomi.africa,housseinou@lomi.africa',
    });
    expect(isEmailAllowed('HACHIM@lomi.africa', policy)).toBe(true);
    expect(isEmailAllowed('someone@lomi.africa', policy)).toBe(false);
  });

  it('no domains and no emails means unrestricted', () => {
    const open = getAuthPolicy({ ALLOWED_EMAIL_DOMAINS: '*' });
    expect(isEmailAllowed('anyone@example.com', open)).toBe(true);
  });
});

describe('googleHostedDomainHint', () => {
  it('is set only for one domain without an exact list', () => {
    expect(googleHostedDomainHint(staff)).toBe('lomi.africa');
    expect(
      googleHostedDomainHint(getAuthPolicy({ ALLOWED_EMAILS: 'a@lomi.africa' }))
    ).toBeUndefined();
    expect(
      googleHostedDomainHint(
        getAuthPolicy({ ALLOWED_EMAIL_DOMAINS: 'a.com,b.com' })
      )
    ).toBeUndefined();
  });
});
