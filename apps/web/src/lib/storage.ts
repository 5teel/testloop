const URL_KEY = 'testloop.baseUrl';
const TOKEN_KEY = 'testloop.token';
const EMAIL_KEY = 'testloop.email';
const KEYS_KEY = 'testloop.apiKeys';
const CAPS_KEY = 'testloop.spendCaps';
const CLAIMS_KEY = 'testloop.claims';
const CHECKINS_KEY = 'testloop.checkedIn';

export interface SpendCaps {
  maxMinutesPerTest?: number;
  requireApprovalAbove?: number;
}

export interface ClaimRef {
  sessionId: string;
  testRequestId: string;
  title: string;
}

export function defaultBaseUrl(): string {
  const fromEnv = import.meta.env.VITE_TESTLOOP_API_URL;
  if (typeof fromEnv === 'string' && fromEnv.trim()) return stripSlash(fromEnv.trim());
  return 'https://api.testloop.dev/v1';
}

export function stripSlash(url: string): string {
  return url.replace(/\/+$/, '');
}

export function getBaseUrl(): string {
  if (typeof localStorage === 'undefined') return defaultBaseUrl();
  return localStorage.getItem(URL_KEY) || defaultBaseUrl();
}

export function readToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function writeToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export function readEmail(): string | null {
  return localStorage.getItem(EMAIL_KEY);
}

export function writeEmail(email: string | null): void {
  if (email) localStorage.setItem(EMAIL_KEY, email);
  else localStorage.removeItem(EMAIL_KEY);
}

export function writeBaseUrl(url: string): void {
  localStorage.setItem(URL_KEY, stripSlash(url.trim()));
}

function readJson<T>(key: string, fallback: T): T {
  const raw = localStorage.getItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function readLocalCaps(): SpendCaps {
  const value = readJson<SpendCaps>(CAPS_KEY, {});
  return value && typeof value === 'object' ? value : {};
}

export function writeLocalCaps(caps: SpendCaps): void {
  localStorage.setItem(CAPS_KEY, JSON.stringify(caps));
}

export function readApiKeys(): Record<string, string> {
  return readJson<Record<string, string>>(KEYS_KEY, {});
}

export function rememberApiKey(projectId: string, apiKey?: string): void {
  if (!apiKey) return;
  const keys = readApiKeys();
  keys[projectId] = apiKey;
  localStorage.setItem(KEYS_KEY, JSON.stringify(keys));
}

export function readClaims(): ClaimRef[] {
  const value = readJson<ClaimRef[]>(CLAIMS_KEY, []);
  return Array.isArray(value) ? value : [];
}

export function rememberClaim(claim: ClaimRef): void {
  const next = [claim, ...readClaims().filter(item => item.sessionId !== claim.sessionId)].slice(0, 20);
  localStorage.setItem(CLAIMS_KEY, JSON.stringify(next));
}

export function readCheckIns(): string[] {
  const raw = sessionStorage.getItem(CHECKINS_KEY);
  if (!raw) return [];
  try {
    const value = JSON.parse(raw) as unknown;
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

export function rememberCheckIn(sessionId: string): void {
  const next = Array.from(new Set([...readCheckIns(), sessionId]));
  sessionStorage.setItem(CHECKINS_KEY, JSON.stringify(next));
}

export function hasCheckedIn(sessionId: string): boolean {
  return readCheckIns().includes(sessionId);
}
