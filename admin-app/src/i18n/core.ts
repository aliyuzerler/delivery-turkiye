import { useSyncExternalStore } from 'react';

/**
 * Turkish and English, for the Delivery Plus admin app. Strings are written in English and looked up as
 * keys: `t('Restaurants')`. Turkish lives in `src/i18n/tr.ts` (the kit's own strings plus this app's);
 * anything missing falls back to the English text. `{name}` placeholders are filled from `params`.
 * A unit test keeps every `t('…')` in the code covered by a Turkish entry.
 *
 * Turkish is the default: Delivery Plus serves Turkey. Pure on purpose (no React Native, no storage):
 * utils can translate in node tests. Saving the choice lives in `device.ts`.
 */
export type Locale = 'tr' | 'en';
export const LOCALES: readonly Locale[] = ['tr', 'en'];
export const LOCALE_NAMES: Record<Locale, string> = { tr: 'Türkçe', en: 'English' };

export type TranslationParams = Record<string, string | number>;

const turkish: Record<string, string> = {};
let current: Locale = initialLocale();
const listeners = new Set<() => void>();

/** Registers Turkish translations (English text → Turkish). Later registrations win. */
export function addTurkish(dictionary: Readonly<Record<string, string>>): void {
  Object.assign(turkish, dictionary);
}

/**
 * The starting language: `EXPO_PUBLIC_DEFAULT_LOCALE` when set (E2E builds and tests pin a language),
 * otherwise English only for an English device and Turkish for everyone else: Delivery Plus serves Turkey.
 */
export function initialLocale(configured = process.env.EXPO_PUBLIC_DEFAULT_LOCALE, device = deviceLanguage()): Locale {
  if (configured === 'tr' || configured === 'en') return configured;
  return device.toLowerCase().startsWith('en') ? 'en' : 'tr';
}

function deviceLanguage(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale ?? '';
  } catch {
    return '';
  }
}

/** `{name}` placeholders filled from params; unknown ones are left as written. */
export function interpolate(template: string, params?: TranslationParams): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match));
}

/** The text in the current language. */
export function t(text: string, params?: TranslationParams): string {
  return interpolate(current === 'tr' ? (turkish[text] ?? text) : text, params);
}

/**
 * A counted noun: `tn(count, '1 restaurant', '{count} restaurants')`. Turkish uses the singular noun
 * after a number ("3 restoran"), so the Turkish dictionary maps both keys to the same text.
 */
export function tn(count: number, one: string, other: string, params?: TranslationParams): string {
  return interpolate(Math.abs(count) === 1 ? one : other, { count, ...params });
}

/** For tests and tooling: the Turkish for an English text, or undefined when missing. */
export function turkishFor(text: string): string | undefined {
  return turkish[text];
}

export function getLocale(): Locale {
  return current;
}

/** Changes the language in memory and re-renders subscribers; `setLocale` in device.ts also saves it. */
export function setCurrentLocale(locale: Locale): void {
  if (locale === current) return;
  current = locale;
  listeners.forEach((listener) => listener());
}

/** Turkish and English both read left to right. */
export function isRTL(_locale: Locale = current): boolean {
  return false;
}

/** BCP 47 tag for Intl formatting (dates, numbers). */
export function intlLocale(locale: Locale = current): string {
  return locale === 'tr' ? 'tr-TR' : 'en-US';
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Re-renders the caller when the language changes. */
export function useLocale(): Locale {
  return useSyncExternalStore(subscribe, getLocale, getLocale);
}
