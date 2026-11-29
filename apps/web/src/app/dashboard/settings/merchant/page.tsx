'use client';

import React, { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import type { MerchantProfileDto } from '@shahnati/shared';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useLocale } from '@/components/layout/LocaleProvider';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  FormField,
  Input,
  PageHeader,
  Skeleton,
  useToast,
} from '@/components/ui';
import { apiFetch } from '@/lib/api-client';

const merchantFormSchema = z.object({
  name: z.string().min(2).max(120),
  slug: z
    .string()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9-]+$/),
  businessType: z.string().max(80).optional(),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().max(20).optional(),
  city: z.string().max(80).optional(),
  address: z.string().max(240).optional(),
  vatNumber: z.string().max(30).optional(),
  crNumber: z.string().max(30).optional(),
});

type MerchantFormValues = z.infer<typeof merchantFormSchema>;

export default function MerchantSettingsPage() {
  const { dict } = useLocale();
  const { notify } = useToast();
  const [profile, setProfile] = useState<MerchantProfileDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<MerchantFormValues>({
    resolver: zodResolver(merchantFormSchema),
  });

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setLoadError(null);
      try {
        const data = await apiFetch<MerchantProfileDto>('/merchant');
        if (!active) return;
        setProfile(data);
        reset({
          name: data.name,
          slug: data.slug,
          businessType: data.businessType ?? '',
          email: data.email ?? '',
          phone: data.phone ?? '',
          city: data.city ?? '',
          address: data.address ?? '',
          vatNumber: data.vatNumber ?? '',
          crNumber: data.crNumber ?? '',
        });
      } catch (err) {
        if (active) setLoadError(err instanceof Error ? err.message : dict.auth.genericError);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [dict.auth.genericError, reset]);

  const onSubmit = async (values: MerchantFormValues) => {
    setSaveError(null);
    try {
      const payload = {
        ...values,
        email: values.email || undefined,
      };
      const updated = await apiFetch<MerchantProfileDto>('/merchant', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      setProfile(updated);
      notify({ title: dict.merchantMgmt.saveSuccess, type: 'success' });
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : dict.auth.genericError);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={dict.merchantMgmt.profileTitle}
        description={dict.merchantMgmt.profileSubtitle}
        breadcrumbs={[
          { label: dict.brandName, href: '/' },
          { label: dict.nav.items.overview.label, href: '/dashboard' },
          { label: dict.nav.items.settings.label, href: '/dashboard/settings' },
          { label: dict.merchantMgmt.profileTitle },
        ]}
        actions={
          profile ? (
            <Badge
              variant={
                profile.status === 'ACTIVE'
                  ? 'success'
                  : profile.status === 'SUSPENDED'
                    ? 'danger'
                    : 'warning'
              }
              dot
            >
              {profile.status}
            </Badge>
          ) : null
        }
      />

      {loading ? (
        <Card>
          <CardContent className="space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-1/2" />
          </CardContent>
        </Card>
      ) : loadError ? (
        <Alert variant="danger">{loadError}</Alert>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>{profile?.name}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              {saveError ? <Alert variant="danger">{saveError}</Alert> : null}

              <div className="grid gap-4 md:grid-cols-2">
                <FormField
                  label={dict.merchantMgmt.nameLabel}
                  htmlFor="m-name"
                  error={errors.name?.message}
                  required
                >
                  <Input id="m-name" hasError={Boolean(errors.name)} {...register('name')} />
                </FormField>

                <FormField
                  label={dict.merchantMgmt.slugLabel}
                  htmlFor="m-slug"
                  error={errors.slug?.message}
                  required
                >
                  <Input
                    id="m-slug"
                    dir="ltr"
                    hasError={Boolean(errors.slug)}
                    {...register('slug')}
                  />
                </FormField>

                <FormField
                  label={dict.merchantMgmt.businessTypeLabel}
                  htmlFor="m-type"
                  error={errors.businessType?.message}
                >
                  <Input id="m-type" {...register('businessType')} />
                </FormField>

                <FormField
                  label={dict.merchantMgmt.emailLabel}
                  htmlFor="m-email"
                  error={errors.email?.message}
                >
                  <Input id="m-email" type="email" dir="ltr" {...register('email')} />
                </FormField>

                <FormField
                  label={dict.merchantMgmt.phoneLabel}
                  htmlFor="m-phone"
                  error={errors.phone?.message}
                >
                  <Input id="m-phone" dir="ltr" {...register('phone')} />
                </FormField>

                <FormField
                  label={dict.merchantMgmt.cityLabel}
                  htmlFor="m-city"
                  error={errors.city?.message}
                >
                  <Input id="m-city" {...register('city')} />
                </FormField>

                <FormField
                  label={dict.merchantMgmt.vatLabel}
                  htmlFor="m-vat"
                  error={errors.vatNumber?.message}
                >
                  <Input id="m-vat" dir="ltr" {...register('vatNumber')} />
                </FormField>

                <FormField
                  label={dict.merchantMgmt.crLabel}
                  htmlFor="m-cr"
                  error={errors.crNumber?.message}
                >
                  <Input id="m-cr" dir="ltr" {...register('crNumber')} />
                </FormField>
              </div>

              <FormField
                label={dict.merchantMgmt.addressLabel}
                htmlFor="m-address"
                error={errors.address?.message}
              >
                <Input id="m-address" {...register('address')} />
              </FormField>

              <div className="flex justify-end pt-2">
                <Button type="submit" variant="primary" loading={isSubmitting}>
                  {dict.common.save}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
