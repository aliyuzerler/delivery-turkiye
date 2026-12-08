import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { describe, expect, it, vi } from 'vitest';

vi.mock('expo-secure-store', () => ({ getItemAsync: vi.fn(), setItemAsync: vi.fn() }));
vi.mock('react-native', () => ({ Platform: { OS: 'web' }, I18nManager: { isRTL: false, allowRTL: vi.fn(), forceRTL: vi.fn() } }));

const { initialLocale, interpolate, setCurrentLocale, tn, turkishFor } = await import('@/i18n');

const SRC = resolve(__dirname, '..');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    // The i18n folder only has example calls in its docs.
    if (statSync(path).isDirectory()) return name === 'i18n' ? [] : sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

/** Every literal `t('…')` / `t("…")` first argument in the app's source. */
function translatedTexts(): Map<string, string> {
  const found = new Map<string, string>();
  const pattern = /\bt\(\s*(['"`])((?:\\.|(?!\1).)*)\1/g;
  for (const file of sourceFiles(SRC)) {
    const text = readFileSync(file, 'utf8');
    for (const match of text.matchAll(pattern)) {
      const literal = match[2].replace(/\\(['"`\\])/g, '$1');
      if (!literal.includes('${')) found.set(literal, file);
    }
  }
  return found;
}

/**
 * A counted noun built from pieces: a count compared with 1 choosing between two texts, as in
 * `n === 1 ? 'restaurant' : 'restaurants'`. Turkish uses the singular after a number, so use tn().
 */
function countedNounPieces(): string[] {
  const pattern =
    /(?:===|!==)\s*1\s*(?:\?\s*(?:t\(\s*)?|[^\n;?]*\)\s*return\s+t\(\s*)(['"`])[^'"`]*[A-Za-z\u00C0-\u024F][^'"`]*\1/g;
  return sourceFiles(SRC).flatMap((file) => {
    const text = readFileSync(file, 'utf8');
    return [...text.matchAll(pattern)].map((match) => `${file.slice(SRC.length + 1)}:${text.slice(0, match.index).split('\n').length}  ${match[0]}`);
  });
}

describe('translations (#151, Turkish)', () => {
  it('has Turkish for every t() text in the code', () => {
    const missing = [...translatedTexts()].filter(([text]) => !turkishFor(text)).map(([text, file]) => `${text}  (${file.slice(SRC.length + 1)})`);
    expect(missing).toEqual([]);
  });

  it('keeps the placeholders of each text in its Turkish', () => {
    const broken = [...translatedTexts().keys()].filter((text) => {
      const names = (value: string) => [...value.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
      const turkish = turkishFor(text);
      return turkish !== undefined && names(turkish) !== names(text);
    });
    expect(broken).toEqual([]);
  });

  it('never builds a counted noun from pieces; tn() handles counted nouns', () => {
    expect(countedNounPieces()).toEqual([]);
  });

  it('fills placeholders and defaults to Turkish unless English is configured or the device is English', () => {
    expect(interpolate('Order {id} is {status}', { id: '1A2B', status: 'ready' })).toBe('Order 1A2B is ready');
    expect(interpolate('{missing} stays', {})).toBe('{missing} stays');
    expect(initialLocale('en', 'tr-TR')).toBe('en');
    expect(initialLocale('', 'en-US')).toBe('en');
    expect(initialLocale('', 'tr-TR')).toBe('tr');
    expect(initialLocale('', '')).toBe('tr');
    try {
      setCurrentLocale('en');
      expect(tn(1, '{count} thing', '{count} things')).toBe('1 thing');
      expect(tn(0, '{count} thing', '{count} things')).toBe('0 things');
    } finally {
      setCurrentLocale(initialLocale());
    }
  });
});
