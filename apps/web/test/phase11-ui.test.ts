import { describe, expect, it } from 'vitest';
import { dictionaries } from '../src/lib/i18n/dictionaries';

describe('Phase 11 Subscriptions & Notifications Dictionaries', () => {
  it('provides Arabic and English keys for subscriptions, notifications, and admin plans', () => {
    const ar = dictionaries.ar;
    const en = dictionaries.en;

    expect(ar.subscriptionsPage.title).toBeTruthy();
    expect(en.subscriptionsPage.title).toBeTruthy();
    expect(ar.notificationsPage.markAllReadBtn).toBeTruthy();
    expect(en.notificationsPage.markAllReadBtn).toBeTruthy();
    expect(ar.adminSubscriptionsPage.recordPaymentBtn).toBeTruthy();
    expect(en.adminSubscriptionsPage.recordPaymentBtn).toBeTruthy();
  });
});
