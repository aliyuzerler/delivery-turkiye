import { getLocale, intlLocale, t } from '@/i18n/core';

export type MoneyLocale = 'tr' | 'en';

const AMOUNT: Record<MoneyLocale, Intl.NumberFormat> = {
  tr: new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
  en: new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
};

/**
 * Currencies the platform can price in. The Turkey launch moves every amount to TRY; EGP is kept
 * until the backend migration lands (delivery-plus #223), so old records still render.
 */
export type Currency = 'TRY' | 'EGP';

/**
 * Money in the current language unless one is given: "₺19,98", or "EGP 19.98" in English for EGP.
 * Pass the response's currency where the backend sends one; amounts without one are TRY on the
 * turkey-launch branch (EGP on upstream). The symbol only labels the amount: nothing is converted.
 * Backend decimals arrive as strings (TypeORM `decimal`) or numbers; both render the same.
 */
export function formatMoney(
  value: string | number | null | undefined,
  locale: MoneyLocale = getLocale(),
  currency: Currency = 'TRY',
): string {
  const amount = typeof value === 'number' ? value : Number.parseFloat(value ?? '');
  const digits = AMOUNT[locale].format(Number.isFinite(amount) ? amount : 0);
  if (currency === 'EGP') return locale === 'tr' ? `${digits} EGP` : `EGP ${digits}`;
  return locale === 'tr' ? `${digits} ₺` : `₺${digits}`;
}

export function shortId(id: string): string {
  return id.slice(0, 8).toUpperCase();
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// Built per call so dates follow the current language; Intl caches the locale data.
const dateFormat = () => new Intl.DateTimeFormat(intlLocale(), { day: 'numeric', month: 'long', year: 'numeric' });
const dateTimeFormat = () => new Intl.DateTimeFormat(intlLocale(), { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' });

export function formatRelativeTime(iso: string | undefined, now: number = Date.now()): string {
  if (!iso) return '';
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return '';

  const diff = Math.max(0, now - time);
  if (diff < MINUTE) return t('Just now');
  if (diff < HOUR) return t('{n}m ago', { n: Math.floor(diff / MINUTE) });
  if (diff < DAY) return t('{n}h ago', { n: Math.floor(diff / HOUR) });
  if (diff < 7 * DAY) return t('{n}d ago', { n: Math.floor(diff / DAY) });
  return dateFormat().format(time);
}

export function formatDateTime(iso: string | undefined): string {
  if (!iso) return '';
  const time = new Date(iso).getTime();
  return Number.isNaN(time) ? '' : dateTimeFormat().format(time);
}

export function formatDate(iso: string | undefined): string {
  if (!iso) return '';
  const time = new Date(iso).getTime();
  return Number.isNaN(time) ? '' : dateFormat().format(time);
}

export function greetingFor(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return t('Good morning');
  if (hour < 18) return t('Good afternoon');
  return t('Good evening');
}

export function firstName(fullName: string | undefined | null): string | null {
  const first = fullName?.trim().split(/\s+/)[0];
  return first ? first : null;
}
