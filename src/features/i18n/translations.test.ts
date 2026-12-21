import { describe, expect, it } from 'vitest';
import { translations } from './translations';

function collectKeys(obj: Record<string, any>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...collectKeys(v, full));
    } else {
      keys.push(full);
    }
  }
  return keys.sort();
}

describe('i18n Translations Completeness', () => {
  it('has identical key sets for Turkish (tr) and English (en)', () => {
    const trKeys = collectKeys(translations.tr);
    const enKeys = collectKeys(translations.en);
    expect(trKeys).toEqual(enKeys);
  });

  it('has no empty translation strings in either language', () => {
    for (const lang of ['tr', 'en'] as const) {
      const flat = JSON.stringify(translations[lang]);
      expect(flat.includes('""')).toBe(false);
    }
  });
});
