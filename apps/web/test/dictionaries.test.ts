import { describe, expect, it } from 'vitest';
import { dictionaries, getDirection } from '../src/lib/i18n/dictionaries';

describe('i18n dictionaries & RTL direction', () => {
  it('defaults Arabic to rtl and English to ltr', () => {
    expect(getDirection('ar')).toBe('rtl');
    expect(getDirection('en')).toBe('ltr');
  });

  it('provides non-empty brand and status labels for both locales', () => {
    expect(dictionaries.ar.brandName).toBe('شحنتي');
    expect(dictionaries.en.brandName).toBe('Shahnati');
    expect(dictionaries.ar.statusPanel.statusMap.ok).toBeTruthy();
    expect(dictionaries.en.statusPanel.statusMap.ok).toBeTruthy();
  });
});
