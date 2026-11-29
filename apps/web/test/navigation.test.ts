import { describe, expect, it } from 'vitest';
import { dictionaries } from '../src/lib/i18n/dictionaries';
import { NAV_GROUPS, NAV_ITEMS } from '../src/lib/navigation/nav-config';

describe('Navigation structure & bilingual coverage', () => {
  it('defines all 12 structural navigation items with unique hrefs and slugs', () => {
    expect(NAV_ITEMS).toHaveLength(12);
    const hrefs = new Set(NAV_ITEMS.map((item) => item.href));
    expect(hrefs.size).toBe(12);
  });

  it('provides Arabic and English labels for every navigation item and group', () => {
    for (const group of NAV_GROUPS) {
      expect(dictionaries.ar.nav.groups[group].length).toBeGreaterThan(0);
      expect(dictionaries.en.nav.groups[group].length).toBeGreaterThan(0);
    }

    for (const item of NAV_ITEMS) {
      expect(dictionaries.ar.nav.items[item.key].label.length).toBeGreaterThan(0);
      expect(dictionaries.en.nav.items[item.key].label.length).toBeGreaterThan(0);
    }
  });
});
