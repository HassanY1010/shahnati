'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import type { NotificationDto, NotificationPreferenceDto } from '@shahnati/shared';
import { useLocale } from '@/components/layout/LocaleProvider';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  PageHeader,
  Tabs,
} from '@/components/ui';
import { apiFetch } from '@/lib/api-client';

const DEFAULT_TYPES = [
  'SUBSCRIPTION_ACTIVATED',
  'INVOICE_OPENED',
  'PAYMENT_FAILED',
  'SHIPMENT_DELIVERED',
];

export default function NotificationsPage() {
  const { dict, locale } = useLocale();
  const t = dict.notificationsPage;

  const [activeTab, setActiveTab] = useState('inbox');
  const [items, setItems] = useState<NotificationDto[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [prefs, setPrefs] = useState<NotificationPreferenceDto[]>([]);
  const [error, setError] = useState<string | null>(null);

  const loadNotifications = useCallback(async () => {
    setError(null);
    try {
      const [listRes, prefRes] = await Promise.all([
        apiFetch<{ items: NotificationDto[]; unreadCount: number }>('/notifications?limit=30'),
        apiFetch<NotificationPreferenceDto[]>('/notifications/preferences'),
      ]);
      setItems(listRes.items ?? []);
      setUnreadCount(listRes.unreadCount ?? 0);
      setPrefs(prefRes ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load notifications');
    }
  }, []);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id: string) => {
    try {
      await apiFetch(`/notifications/${id}/read`, { method: 'POST' });
      await loadNotifications();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to mark read');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await apiFetch('/notifications/read-all', { method: 'POST' });
      await loadNotifications();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to mark all read');
    }
  };

  const handleTogglePref = async (
    notificationType: string,
    inAppEnabled: boolean,
    emailEnabled: boolean,
  ) => {
    try {
      await apiFetch('/notifications/preferences', {
        method: 'PUT',
        body: JSON.stringify({ notificationType, inAppEnabled, emailEnabled }),
      });
      await loadNotifications();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update preference');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.title}
        description={t.subtitle}
        actions={
          <div className="flex items-center gap-3">
            <Badge variant="info">
              {t.unreadLabel}: {unreadCount}
            </Badge>
            <Button size="sm" variant="outline" onClick={() => void handleMarkAllRead()}>
              <CheckCheck className="h-4 w-4" />
              {t.markAllReadBtn}
            </Button>
          </div>
        }
      />

      {error ? <Alert variant="danger">{error}</Alert> : null}

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        items={[
          {
            id: 'inbox',
            label: t.inboxTab,
            content: (
              <Card>
                <CardContent className="pt-6 space-y-3">
                  {items.length === 0 ? (
                    <EmptyState
                      icon={<Bell className="h-8 w-8 text-slate-400" />}
                      title={t.noNotifications}
                      description={t.subtitle}
                    />
                  ) : (
                    items.map((n) => (
                      <div
                        key={n.id}
                        className={`flex items-start justify-between p-4 rounded-lg border ${
                          n.isRead ? 'border-slate-200' : 'border-blue-300 bg-blue-50/30'
                        }`}
                      >
                        <div className="space-y-1">
                          <p className="font-semibold text-sm">
                            {locale === 'ar' ? n.titleAr : n.titleEn}
                          </p>
                          <p className="text-xs text-slate-600">
                            {locale === 'ar' ? n.bodyAr : n.bodyEn}
                          </p>
                          <p className="text-[11px] text-slate-400 font-mono">
                            {new Date(n.createdAt).toLocaleString()}
                          </p>
                        </div>
                        {!n.isRead ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => void handleMarkRead(n.id)}
                          >
                            {t.markReadBtn}
                          </Button>
                        ) : null}
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            ),
          },
          {
            id: 'preferences',
            label: t.preferencesTab,
            content: (
              <Card>
                <CardContent className="pt-6 space-y-4">
                  {DEFAULT_TYPES.map((typeCode) => {
                    const found = prefs.find((p) => p.notificationType === typeCode);
                    const inApp = found ? found.inAppEnabled : true;
                    const email = found ? found.emailEnabled : true;
                    return (
                      <div
                        key={typeCode}
                        className="flex items-center justify-between border-b pb-3 last:border-0"
                      >
                        <span className="font-mono text-xs font-medium">{typeCode}</span>
                        <div className="flex items-center gap-4 text-sm">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={inApp}
                              onChange={(e) =>
                                void handleTogglePref(typeCode, e.target.checked, email)
                              }
                            />
                            {t.inAppLabel}
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={email}
                              onChange={(e) =>
                                void handleTogglePref(typeCode, inApp, e.target.checked)
                              }
                            />
                            {t.emailLabel}
                          </label>
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            ),
          },
        ]}
      />
    </div>
  );
}
