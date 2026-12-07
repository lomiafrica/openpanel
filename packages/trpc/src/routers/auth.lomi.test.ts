// lomi.africa: the staff-only sign-in rules on the auth router (see LOMI.md).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// `@openpanel/auth` builds its Arctic clients from env at import time.
vi.hoisted(() => {
  process.env.GOOGLE_CLIENT_ID = 'client-id';
  process.env.GOOGLE_CLIENT_SECRET = 'client-secret';
  process.env.GOOGLE_REDIRECT_URI =
    'https://panel.lomi.africa/api/oauth/google/callback';
});

const db = vi.hoisted(() => ({
  user: { create: vi.fn(), findUnique: vi.fn() },
  session: { create: vi.fn() },
}));
vi.mock('@openpanel/db', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@openpanel/db')>()),
  db,
  getIsRegistrationAllowed: vi.fn().mockResolvedValue(true),
  getUserAccount: vi.fn().mockResolvedValue(null),
  connectUserToOrganization: vi.fn(),
}));
vi.mock('@openpanel/redis', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@openpanel/redis')>()),
  getRedisCache: () => ({}),
}));

const { authRouter } = await import('./auth');

function caller() {
  const cookies: Record<string, string> = {};
  return authRouter.createCaller({
    req: {
      log: { error: vi.fn(), info: vi.fn(), warn: vi.fn(), debug: vi.fn() },
    },
    res: {},
    session: { session: null, user: null, userId: null },
    setCookie: (key: string, value: string) => {
      cookies[key] = value;
    },
    cookies: {},
  } as never);
}

const SIGN_UP = {
  email: 'someone@lomi.africa',
  password: 'correct horse battery',
  confirmPassword: 'correct horse battery',
  firstName: 'Some',
  lastName: 'One',
};

beforeEach(() => {
  vi.stubEnv('GOOGLE_CLIENT_ID', 'client-id');
  vi.stubEnv('GOOGLE_CLIENT_SECRET', 'client-secret');
  vi.stubEnv(
    'GOOGLE_REDIRECT_URI',
    'https://panel.lomi.africa/api/oauth/google/callback'
  );
  vi.stubEnv('GITHUB_CLIENT_ID', 'gh');
  vi.stubEnv('GITHUB_CLIENT_SECRET', 'gh-secret');
  vi.stubEnv('GITHUB_REDIRECT_URI', 'https://x/oauth/github/callback');
  db.user.create.mockReset();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('auth.providers', () => {
  it('reports every method on by default', async () => {
    expect(await caller().providers()).toEqual({
      google: true,
      github: true,
      password: true,
    });
  });

  it('turns GitHub and password off with the two flags', async () => {
    vi.stubEnv('DISABLE_PASSWORD_AUTH', 'true');
    vi.stubEnv('DISABLE_GITHUB_AUTH', 'true');
    expect(await caller().providers()).toEqual({
      google: true,
      github: false,
      password: false,
    });
  });
});

describe('signUpEmail', () => {
  it('is refused when password auth is disabled', async () => {
    vi.stubEnv('DISABLE_PASSWORD_AUTH', 'true');
    await expect(caller().signUpEmail(SIGN_UP)).rejects.toThrow(
      'Email and password sign-in is disabled'
    );
    expect(db.user.create).not.toHaveBeenCalled();
  });

  it('is refused for an email outside the allowed list', async () => {
    vi.stubEnv('ALLOWED_EMAILS', 'babacar@lomi.africa');
    await expect(caller().signUpEmail(SIGN_UP)).rejects.toThrow('not allowed');
    expect(db.user.create).not.toHaveBeenCalled();
  });

  it('is refused for another domain by default', async () => {
    await expect(
      caller().signUpEmail({ ...SIGN_UP, email: 'eve@gmail.com' })
    ).rejects.toThrow('not allowed');
    expect(db.user.create).not.toHaveBeenCalled();
  });
});

describe('signInOAuth', () => {
  it('refuses GitHub when disabled', async () => {
    vi.stubEnv('DISABLE_GITHUB_AUTH', 'true');
    await expect(caller().signInOAuth({ provider: 'github' })).rejects.toThrow(
      'GitHub sign-in is disabled'
    );
  });

  it('sends Google the registered redirect URI and the hd hint', async () => {
    const { url } = await caller().signInOAuth({ provider: 'google' });
    const params = new URL(url).searchParams;
    expect(params.get('client_id')).toBe('client-id');
    expect(params.get('redirect_uri')).toBe(
      'https://panel.lomi.africa/api/oauth/google/callback'
    );
    expect(params.get('hd')).toBe('lomi.africa');
  });

  it('omits the hd hint when ALLOWED_EMAILS is set', async () => {
    vi.stubEnv('ALLOWED_EMAILS', 'babacar@lomi.africa');
    const { url } = await caller().signInOAuth({ provider: 'google' });
    expect(new URL(url).searchParams.get('hd')).toBeNull();
  });
});
