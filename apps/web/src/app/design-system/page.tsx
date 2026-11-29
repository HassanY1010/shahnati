'use client';

import React, { useState } from 'react';
import { Layers } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useLocale } from '@/components/layout/LocaleProvider';
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  EmptyState,
  FormField,
  Input,
  Modal,
  PageHeader,
  Pagination,
  RadioGroup,
  Select,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  Textarea,
  Tooltip,
  useToast,
} from '@/components/ui';

export default function DesignSystemPage() {
  const { dict } = useLocale();
  const { notify } = useToast();
  const [activeTab, setActiveTab] = useState('controls');
  const [modalOpen, setModalOpen] = useState(false);
  const [radioValue, setRadioValue] = useState('rtl');
  const [page, setPage] = useState(1);

  return (
    <AppShell>
      <PageHeader
        title={dict.designSystem.title}
        description={dict.designSystem.subtitle}
        breadcrumbs={[
          { label: dict.brandName, href: '/' },
          { label: dict.nav.items.overview.label, href: '/dashboard' },
          { label: dict.nav.designSystemLink },
        ]}
      />

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        items={[
          {
            id: 'controls',
            label: dict.designSystem.tabs.controls,
            content: (
              <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle>Buttons & Badges</CardTitle>
                    <CardDescription>Interactive states, variants, and status tokens</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-5">
                    <div className="flex flex-wrap gap-2">
                      <Button variant="primary">Primary</Button>
                      <Button variant="secondary">Secondary</Button>
                      <Button variant="outline">Outline</Button>
                      <Button variant="ghost">Ghost</Button>
                      <Button variant="danger">Danger</Button>
                      <Button variant="primary" loading>
                        Loading
                      </Button>
                      <Button variant="outline" disabled>
                        Disabled
                      </Button>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="neutral" dot>Neutral</Badge>
                      <Badge variant="primary" dot>Primary</Badge>
                      <Badge variant="success" dot>Success</Badge>
                      <Badge variant="warning" dot>Warning</Badge>
                      <Badge variant="danger" dot>Danger</Badge>
                      <Badge variant="info" dot>Info</Badge>
                      <Tooltip content="SHAHNATI Avatar">
                        <Avatar initials="SH" />
                      </Tooltip>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Form Primitives</CardTitle>
                    <CardDescription>RTL/LTR logical alignment and validation states</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <FormField
                      label="Input Field"
                      htmlFor="ds-input"
                      helperText="Supports RTL & LTR automatic alignment"
                      required
                    >
                      <Input id="ds-input" placeholder="SHN-000" />
                    </FormField>
                    <FormField label="Select Control" htmlFor="ds-select">
                      <Select
                        id="ds-select"
                        options={[
                          { value: 'riyadh', label: 'الرياض — Riyadh' },
                          { value: 'jeddah', label: 'جدة — Jeddah' },
                        ]}
                      />
                    </FormField>
                    <FormField label="Textarea" htmlFor="ds-textarea">
                      <Textarea id="ds-textarea" placeholder="..." />
                    </FormField>
                    <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                      <Checkbox label="Checkbox control" defaultChecked />
                      <RadioGroup
                        name="ds-radio"
                        value={radioValue}
                        onChange={setRadioValue}
                        options={[
                          { value: 'rtl', label: 'RTL' },
                          { value: 'ltr', label: 'LTR' },
                        ]}
                      />
                    </div>
                  </CardContent>
                </Card>
              </div>
            ),
          },
          {
            id: 'feedback',
            label: dict.designSystem.tabs.feedback,
            content: (
              <div className="space-y-6">
                <div className="grid gap-3 md:grid-cols-2">
                  <Alert variant="info" title="Info">System notice</Alert>
                  <Alert variant="success" title="Success">Operation verified</Alert>
                  <Alert variant="warning" title="Warning">Configuration pending</Alert>
                  <Alert variant="danger" title="Error">Validation failed</Alert>
                </div>

                <Card>
                  <CardContent className="flex flex-wrap items-center gap-3">
                    <Button variant="primary" onClick={() => setModalOpen(true)}>
                      {dict.designSystem.sampleModal.trigger}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() =>
                        notify({
                          title: dict.designSystem.sampleToast.title,
                          description: dict.designSystem.sampleToast.description,
                          type: 'success',
                        })
                      }
                    >
                      {dict.designSystem.sampleToast.trigger}
                    </Button>
                  </CardContent>
                </Card>

                <Modal
                  open={modalOpen}
                  onClose={() => setModalOpen(false)}
                  title={dict.designSystem.sampleModal.title}
                  closeLabel={dict.common.close}
                  footer={
                    <>
                      <Button variant="outline" onClick={() => setModalOpen(false)}>
                        {dict.common.close}
                      </Button>
                      <Button variant="primary" onClick={() => setModalOpen(false)}>
                        {dict.common.confirm}
                      </Button>
                    </>
                  }
                >
                  <p>{dict.designSystem.sampleModal.body}</p>
                </Modal>
              </div>
            ),
          },
          {
            id: 'data',
            label: dict.designSystem.tabs.data,
            content: (
              <div className="space-y-6">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{dict.designSystem.sampleTable.colRef}</TableHead>
                      <TableHead>{dict.designSystem.sampleTable.colType}</TableHead>
                      <TableHead>{dict.designSystem.sampleTable.colStatus}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow>
                      <TableCell className="tabular-nums font-medium">UI-01</TableCell>
                      <TableCell>Table & Pagination</TableCell>
                      <TableCell>
                        <Badge variant="success" dot>Ready</Badge>
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
                <Pagination page={page} totalPages={3} onPageChange={setPage} />

                <div className="grid gap-4 md:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle>Loading Skeleton</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2.5">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-4 w-1/2" />
                      <Skeleton className="h-10 w-full" />
                    </CardContent>
                  </Card>

                  <EmptyState
                    icon={<Layers className="h-5 w-5" aria-hidden="true" />}
                    title={dict.common.noData}
                    description={dict.designSystem.sampleTable.emptyText}
                  />
                </div>
              </div>
            ),
          },
        ]}
      />
    </AppShell>
  );
}
