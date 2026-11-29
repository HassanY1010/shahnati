import { describe, expect, it } from 'vitest';
import { dictionaries } from '../src/lib/i18n/dictionaries';

describe('Phase 12 Analytics & Reports Dictionaries', () => {
  it('provides Arabic and English keys for analytics, charts, and report exports', () => {
    expect(dictionaries.ar.analyticsReportsPage.title).toBeTruthy();
    expect(dictionaries.en.analyticsReportsPage.title).toBeTruthy();
    expect(dictionaries.ar.analyticsReportsPage.exportCsv).toBeTruthy();
    expect(dictionaries.en.analyticsReportsPage.exportPdf).toBeTruthy();
    expect(dictionaries.ar.adminAnalyticsPage.collectedRevenue).toBeTruthy();
    expect(dictionaries.en.adminAnalyticsPage.collectedRevenue).toBeTruthy();
  });
});
