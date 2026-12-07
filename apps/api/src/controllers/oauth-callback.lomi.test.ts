// lomi.africa: the Google/GitHub callbacks enforce the staff rule (see LOMI.md).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({
  account: { findFirst: vi.fn(), update: vi.fn(), create: vi.fn() },
  user: { findFirst: vi.fn(), create: vi.fn(), findUnique: vi.fn() },
  session: { create: vi.fn() },
}));
const idToken = vi.hoisted(() => ({ claims: {} as Record<string, unknown> }));

vi.mock('@openpanel/db', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@openpanel/db')>()),
  db,
  getIsRegistrationAllowed: vi.fn().mockResolvedValue(true),
  connectUserToOrganization: vi.fn(),
}));
vi.mock('@openpanel/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@openpanel/auth')>();
  return {
    ...actual,
    google: {
      validateAuthorizationCode: vi
        .fn()
        .mockResolvedValue({ idToken: () => 'id-token' }),
    },
    Arctic: { ...actual.Arctic, decodeIdToken: () => idToken.claims },
  };
});

const { githubCallback, googleCallback } = await import(
  './oauth-callback.controller'
);

function request() {
  return {
    query: { code: 'code', state: 'state' },
    cookies: { google_oauth_state: 'state', google_code_verifier: 'v' },
    log: { error: vi.fn() },
  };
}

function reply() {
  const r = {
    location: '',
    request: { id: 'req-1' },
    log: { error: vi.fn() },
    clearCookie: vi.fn(),
    setCookie: vi.fn(),
    redirect: (url: string) => {
      r.location = url;
      return r;
    },
  };
  return r;
}

async function googleSignIn(email: string, emailVerified = true) {
  idToken.claims = {
    sub: 'google-sub',
    email,
    email_verified: emailVerified,
    given_name: 'Ada',
  };
  const r = reply();
  await googleCallback(request() as never, r as never);
  return new URL(r.location);
}

beforeEach(() => {
  vi.stubEnv('DASHBOARD_URL', 'https://panel.lomi.africa');
  vi.stubEnv('ALLOWED_EMAILS', 'babacar@lomi.africa,hachim@lomi.africa');
  for (const fn of [
    db.account.findFirst,
    db.account.create,
    db.user.findFirst,
    db.user.create,
    db.session.create,
  ]) {
    fn.mockReset();
  }
  db.account.findFirst.mockResolvedValue(null);
  db.user.findFirst.mockResolvedValue(null);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('googleCallback (lomi staff rule)', () => {
  it('creates and signs in an allowlisted staff member', async () => {
    db.user.create.mockResolvedValue({
      id: 'u1',
      email: 'babacar@lomi.africa',
    });
    db.user.findUnique.mockResolvedValue({ email: 'babacar@lomi.africa' });
    const location = await googleSignIn('Babacar@lomi.africa');
    expect(location.pathname).toBe('/');
    expect(db.user.create).toHaveBeenCalledOnce();
    expect(db.session.create).toHaveBeenCalledOnce();
  });

  it('refuses a new user outside the list and creates nothing', async () => {
    const location = await googleSignIn('someone@lomi.africa');
    expect(location.pathname).toBe('/login');
    expect(location.searchParams.get('error')).toMatch(/not allowed/);
    expect(db.user.create).not.toHaveBeenCalled();
    expect(db.session.create).not.toHaveBeenCalled();
  });

  it('refuses an existing account outside the list', async () => {
    db.account.findFirst.mockResolvedValue({ id: 'a1', userId: 'u2' });
    const location = await googleSignIn('outsider@gmail.com');
    expect(location.searchParams.get('error')).toMatch(/not allowed/);
    expect(db.session.create).not.toHaveBeenCalled();
  });

  it('links Google to an existing password user on an allowed email', async () => {
    db.user.findFirst.mockResolvedValue({
      id: 'u3',
      email: 'hachim@lomi.africa',
    });
    db.account.create.mockResolvedValue({ id: 'a3', userId: 'u3' });
    db.user.findUnique.mockResolvedValue({ email: 'hachim@lomi.africa' });
    const location = await googleSignIn('Hachim@lomi.africa');
    expect(location.pathname).toBe('/');
    expect(db.account.create).toHaveBeenCalledWith({
      data: {
        userId: 'u3',
        provider: 'google',
        providerId: 'google-sub',
        email: 'Hachim@lomi.africa',
      },
    });
    expect(db.user.create).not.toHaveBeenCalled();
    expect(db.session.create).toHaveBeenCalledOnce();
  });

  it('refuses an unverified Google email', async () => {
    const location = await googleSignIn('babacar@lomi.africa', false);
    expect(location.searchParams.get('error')).toBe(
      'Email not verified with Google'
    );
    expect(db.session.create).not.toHaveBeenCalled();
  });
});

describe('githubCallback', () => {
  it('is refused outright when DISABLE_GITHUB_AUTH is set', async () => {
    vi.stubEnv('DISABLE_GITHUB_AUTH', 'true');
    const r = reply();
    await githubCallback(request() as never, r as never);
    expect(new URL(r.location).searchParams.get('error')).toBe(
      'GitHub sign-in is disabled'
    );
  });
});
