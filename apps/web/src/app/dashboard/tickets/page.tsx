'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { MessageSquare, Plus } from 'lucide-react';
import { useLocale } from '@/components/layout/LocaleProvider';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  PageHeader,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { apiFetch } from '@/lib/api-client';

interface TicketItem {
  id: string;
  ticketNumber: string;
  subject: string;
  category: string;
  priority: string;
  status: string;
  createdAt: string;
}

export default function TicketsPage() {
  const { dict, locale } = useLocale();
  const isAr = locale === 'ar';

  const [items, setItems] = useState<TicketItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [subject, setSubject] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [description, setDescription] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<TicketItem[]>('/tickets');
      setItems(Array.isArray(res) ? res : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load tickets');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch('/tickets', {
        method: 'POST',
        body: JSON.stringify({ subject, priority, description }),
      });
      setSubject('');
      setDescription('');
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create ticket');
    }
  };

  const handleClose = async (id: string) => {
    try {
      await apiFetch(`/tickets/${id}/close`, { method: 'PATCH' });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to close ticket');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={dict.nav.items.tickets.label}
        description={dict.nav.items.tickets.description}
        actions={
          <Button onClick={() => setShowForm((v) => !v)}>
            <Plus className="h-4 w-4" />
            <span>{isAr ? 'فتح تذكرة جديدة' : 'New Ticket'}</span>
          </Button>
        }
      />

      {error ? <Alert variant="danger">{error}</Alert> : null}

      {showForm ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{isAr ? 'تذكرة دعم فني' : 'Support Ticket'}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="grid gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder={isAr ? 'عنوان التذكرة' : 'Subject'} required />
                <Select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  options={[
                    { value: 'LOW', label: isAr ? 'منخفضة' : 'Low' },
                    { value: 'MEDIUM', label: isAr ? 'متوسطة' : 'Medium' },
                    { value: 'HIGH', label: isAr ? 'عالية' : 'High' },
                  ]}
                />
              </div>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={isAr ? 'اشرح المشكلة بالتفصيل...' : 'Describe your issue...'}
                rows={4}
                required
                className="w-full rounded-[var(--shn-radius-md)] border border-[var(--shn-border-strong)] bg-[var(--shn-bg-surface)] p-3 text-sm"
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  {dict.common.cancel}
                </Button>
                <Button type="submit">{dict.common.save}</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardContent className="pt-6">
          {loading ? (
            <div className="py-10 text-center text-sm text-slate-500">{dict.common.loading}</div>
          ) : items.length === 0 ? (
            <EmptyState
              icon={<MessageSquare className="h-8 w-8 text-slate-400" />}
              title={isAr ? 'لا توجد تذاكر دعم' : 'No support tickets'}
              description={dict.nav.items.tickets.description}
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>#</TableHead>
                    <TableHead>{isAr ? 'العنوان' : 'Subject'}</TableHead>
                    <TableHead>{isAr ? 'الأولوية' : 'Priority'}</TableHead>
                    <TableHead>{isAr ? 'الحالة' : 'Status'}</TableHead>
                    <TableHead>{isAr ? 'إجراءات' : 'Actions'}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell className="font-mono text-xs">{t.ticketNumber}</TableCell>
                      <TableCell className="font-medium">{t.subject}</TableCell>
                      <TableCell>{t.priority}</TableCell>
                      <TableCell>
                        <Badge variant={t.status === 'OPEN' ? 'warning' : 'success'}>
                          {t.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {t.status === 'OPEN' ? (
                          <Button size="sm" variant="outline" onClick={() => handleClose(t.id)}>
                            {isAr ? 'إغلاق' : 'Close'}
                          </Button>
                        ) : null}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
