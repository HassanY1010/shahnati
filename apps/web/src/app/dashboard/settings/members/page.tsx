'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { UserPlus } from 'lucide-react';
import type { MerchantMemberDto, PaginatedResponse } from '@shahnati/shared';
import { useLocale } from '@/components/layout/LocaleProvider';
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  FormField,
  Input,
  Modal,
  PageHeader,
  Pagination,
  Select,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useToast,
} from '@/components/ui';
import { apiFetch } from '@/lib/api-client';

export default function MerchantMembersPage() {
  const { dict, locale } = useLocale();
  const { notify } = useToast();

  const [data, setData] = useState<PaginatedResponse<MerchantMemberDto> | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [addEmail, setAddEmail] = useState('');
  const [addRole, setAddRole] = useState('MERCHANT_STAFF');
  const [addSubmitting, setAddSubmitting] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  const [removeTarget, setRemoveTarget] = useState<MerchantMemberDto | null>(null);
  const [removing, setRemoving] = useState(false);

  const loadMembers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: '10',
        ...(search.trim() ? { search: search.trim() } : {}),
      });
      const res = await apiFetch<PaginatedResponse<MerchantMemberDto>>(
        `/merchant/members?${qs.toString()}`,
      );
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : dict.auth.genericError);
    } finally {
      setLoading(false);
    }
  }, [dict.auth.genericError, page, search]);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError(null);
    setAddSubmitting(true);
    try {
      await apiFetch('/merchant/members', {
        method: 'POST',
        body: JSON.stringify({ email: addEmail, roleCode: addRole }),
      });
      setAddOpen(false);
      setAddEmail('');
      notify({ title: dict.merchantMgmt.addMemberBtn, type: 'success' });
      await loadMembers();
    } catch (err) {
      setAddError(err instanceof Error ? err.message : dict.auth.genericError);
    } finally {
      setAddSubmitting(false);
    }
  };

  const handleRoleChange = async (member: MerchantMemberDto, roleCode: string) => {
    try {
      await apiFetch(`/merchant/members/${member.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ roleCode }),
      });
      await loadMembers();
    } catch (err) {
      notify({
        title: err instanceof Error ? err.message : dict.auth.genericError,
        type: 'danger',
      });
    }
  };

  const handleToggleStatus = async (member: MerchantMemberDto) => {
    const nextStatus = member.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      await apiFetch(`/merchant/members/${member.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      await loadMembers();
    } catch (err) {
      notify({
        title: err instanceof Error ? err.message : dict.auth.genericError,
        type: 'danger',
      });
    }
  };

  const handleRemove = async () => {
    if (!removeTarget) return;
    setRemoving(true);
    try {
      await apiFetch(`/merchant/members/${removeTarget.id}`, { method: 'DELETE' });
      setRemoveTarget(null);
      await loadMembers();
    } catch (err) {
      notify({
        title: err instanceof Error ? err.message : dict.auth.genericError,
        type: 'danger',
      });
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={dict.merchantMgmt.membersTitle}
        description={dict.merchantMgmt.membersSubtitle}
        breadcrumbs={[
          { label: dict.brandName, href: '/' },
          { label: dict.nav.items.overview.label, href: '/dashboard' },
          { label: dict.nav.items.settings.label, href: '/dashboard/settings' },
          { label: dict.merchantMgmt.membersTitle },
        ]}
        actions={
          <Button variant="primary" onClick={() => setAddOpen(true)}>
            <UserPlus className="h-4 w-4" />
            <span>{dict.merchantMgmt.addMemberBtn}</span>
          </Button>
        }
      />

      <div className="max-w-sm">
        <Input
          value={search}
          onChange={(e) => {
            setPage(1);
            setSearch(e.target.value);
          }}
          placeholder={dict.merchantMgmt.searchPlaceholder}
        />
      </div>

      {loading ? (
        <Skeleton className="h-48 w-full" />
      ) : error ? (
        <Alert variant="danger">{error}</Alert>
      ) : !data || data.items.length === 0 ? (
        <EmptyState title={dict.common.noData} description={dict.merchantMgmt.membersSubtitle} />
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{dict.auth.fullNameLabel}</TableHead>
                <TableHead>{dict.auth.emailLabel}</TableHead>
                <TableHead>{dict.merchantMgmt.roleLabel}</TableHead>
                <TableHead>{dict.merchantMgmt.statusLabel}</TableHead>
                <TableHead>{dict.merchantMgmt.joinedAtLabel}</TableHead>
                <TableHead>{dict.merchantMgmt.actionsLabel}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((member) => (
                <TableRow key={member.id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <span>{member.user.fullName}</span>
                      {member.isOwner ? (
                        <Badge variant="primary">{dict.merchantMgmt.ownerBadge}</Badge>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell dir="ltr" className="text-xs text-[var(--shn-ink-secondary)]">
                    {member.user.email}
                  </TableCell>
                  <TableCell>
                    {member.isOwner ? (
                      <Badge variant="neutral">
                        {locale === 'ar' ? member.role.nameAr : member.role.nameEn}
                      </Badge>
                    ) : (
                      <Select
                        value={member.role.code}
                        onChange={(e) => void handleRoleChange(member, e.target.value)}
                        options={[
                          { value: 'MERCHANT', label: 'MERCHANT' },
                          { value: 'MERCHANT_STAFF', label: 'MERCHANT_STAFF' },
                        ]}
                        className="h-8 w-40 text-xs"
                      />
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={member.status === 'ACTIVE' ? 'success' : 'danger'} dot>
                      {member.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="tabular-nums text-xs text-[var(--shn-ink-muted)]">
                    {new Date(member.createdAt).toLocaleDateString(
                      locale === 'ar' ? 'ar-SA' : 'en-US',
                    )}
                  </TableCell>
                  <TableCell>
                    {!member.isOwner ? (
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => void handleToggleStatus(member)}
                        >
                          {member.status === 'ACTIVE'
                            ? dict.merchantMgmt.suspendBtn
                            : dict.merchantMgmt.activateBtn}
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => setRemoveTarget(member)}
                        >
                          {dict.merchantMgmt.removeBtn}
                        </Button>
                      </div>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <Pagination page={data.page} totalPages={data.totalPages} onPageChange={setPage} />
        </>
      )}

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title={dict.merchantMgmt.addMemberTitle}
        closeLabel={dict.common.close}
      >
        <form onSubmit={handleAddMember} className="space-y-4">
          {addError ? <Alert variant="danger">{addError}</Alert> : null}
          <FormField label={dict.merchantMgmt.memberEmailLabel} htmlFor="add-member-email" required>
            <Input
              id="add-member-email"
              type="email"
              dir="ltr"
              value={addEmail}
              onChange={(e) => setAddEmail(e.target.value)}
              required
            />
          </FormField>
          <FormField label={dict.merchantMgmt.roleLabel} htmlFor="add-member-role" required>
            <Select
              id="add-member-role"
              value={addRole}
              onChange={(e) => setAddRole(e.target.value)}
              options={[
                { value: 'MERCHANT_STAFF', label: 'MERCHANT_STAFF' },
                { value: 'MERCHANT', label: 'MERCHANT' },
              ]}
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setAddOpen(false)}>
              {dict.common.cancel}
            </Button>
            <Button type="submit" variant="primary" loading={addSubmitting}>
              {dict.merchantMgmt.addMemberBtn}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(removeTarget)}
        onClose={() => setRemoveTarget(null)}
        title={dict.merchantMgmt.removeConfirmTitle}
        closeLabel={dict.common.close}
        footer={
          <>
            <Button variant="outline" onClick={() => setRemoveTarget(null)}>
              {dict.common.cancel}
            </Button>
            <Button variant="danger" loading={removing} onClick={() => void handleRemove()}>
              {dict.merchantMgmt.removeBtn}
            </Button>
          </>
        }
      >
        <p>{dict.merchantMgmt.removeConfirmBody}</p>
      </Modal>
    </div>
  );
}
