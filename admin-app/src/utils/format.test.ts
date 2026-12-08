import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('expo-secure-store', () => ({ getItemAsync: vi.fn(), setItemAsync: vi.fn() }));
vi.mock('react-native', () => ({ Platform: { OS: 'web' }, I18nManager: { isRTL: false, allowRTL: vi.fn(), forceRTL: vi.fn() } }));

const { setCurrentLocale, initialLocale } = await import('@/i18n');
const { formatMoney, formatRelativeTime, greetingFor, shortId } = await import('@/utils/format');

describe('formatMoney', () => {
  it('labels TRY amounts in the current language', () => {
    setCurrentLocale('tr');
    expect(formatMoney('19.98')).toBe('19,98 ₺');
    expect(formatMoney(1250)).toBe('1.250,00 ₺');
    setCurrentLocale('en');
    expect(formatMoney('19.98')).toBe('₺19.98');
  });

  it('still renders EGP amounts until the TRY migration lands', () => {
    setCurrentLocale('tr');
    expect(formatMoney('19.98', 'tr', 'EGP')).toBe('19,98 EGP');
    setCurrentLocale('en');
    expect(formatMoney('19.98', 'en', 'EGP')).toBe('EGP 19.98');
  });

  it('renders missing and invalid amounts as zero', () => {
    setCurrentLocale('tr');
    expect(formatMoney(null)).toBe('0,00 ₺');
    expect(formatMoney(undefined)).toBe('0,00 ₺');
    expect(formatMoney('not-a-number')).toBe('0,00 ₺');
  });
});

describe('formatRelativeTime', () => {
  const now = Date.parse('2026-12-08T12:00:00Z');

  it('steps through minutes, hours and days', () => {
    setCurrentLocale('tr');
    expect(formatRelativeTime(new Date(now - 30_000).toISOString(), now)).toBe('şimdi');
    expect(formatRelativeTime(new Date(now - 5 * 60_000).toISOString(), now)).toBe('5 dk önce');
    expect(formatRelativeTime(new Date(now - 3 * 60 * 60_000).toISOString(), now)).toBe('3 sa önce');
    expect(formatRelativeTime(new Date(now - 2 * 24 * 60 * 60_000).toISOString(), now)).toBe('2 gün önce');
  });

  it('falls back to a date and stays empty without one', () => {
    expect(formatRelativeTime('2026-11-01T12:00:00Z', now)).toMatch(/2026/);
    expect(formatRelativeTime(undefined, now)).toBe('');
    expect(formatRelativeTime('not-a-date', now)).toBe('');
  });
});

describe('shortId and greeting', () => {
  it('shows the first eight characters in capitals', () => {
    expect(shortId('9f8b7c6d-1234-5678-9abc-def012345678')).toBe('9F8B7C6D');
  });

  it('greets by the hour', () => {
    setCurrentLocale('tr');
    expect(greetingFor(new Date('2026-12-08T09:00:00'))).toBe('Günaydın');
    expect(greetingFor(new Date('2026-12-08T14:00:00'))).toBe('İyi günler');
    expect(greetingFor(new Date('2026-12-08T20:00:00'))).toBe('İyi akşamlar');
  });
});

afterEach(() => {
  setCurrentLocale(initialLocale());
  vi.restoreAllMocks();
});
