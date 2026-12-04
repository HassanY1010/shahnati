'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  MapPin,
  Package,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  PaymentMethodType,
  RateComparisonResponse,
  ShipmentDto,
} from '@shahnati/shared';
import { DeliveryLocationMap } from '@/components/shipments/DeliveryLocationMap';
import { Alert, Button, Input, Modal, Select } from '@/components/ui';
import { apiFetch } from '@/lib/api-client';

interface CreateShipmentModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
  locale: 'ar' | 'en';
}

interface ProductItem {
  id: string;
  name: string;
  sku: string;
  weightKg: string;
  quantity: string;
  price: string;
}

interface PackageItem {
  id: string;
  packagingType: string;
  lengthCm: string;
  widthCm: string;
  heightCm: string;
  weightKg: string;
}

export function CreateShipmentModal({
  open,
  onClose,
  onCreated,
  locale,
}: CreateShipmentModalProps) {
  const isAr = locale === 'ar';
  const [step, setStep] = useState<1 | 2>(1);

  // Step 1: Recipient Info
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [shortAddress, setShortAddress] = useState('');
  const [streetDetails, setStreetDetails] = useState('');
  const [showMap, setShowMap] = useState(true);
  const [latitude, setLatitude] = useState<number | null>(24.7136);
  const [longitude, setLongitude] = useState<number | null>(46.6753);
  const [country, setCountry] = useState('SA');
  const [city, setCity] = useState('الرياض');
  const [district, setDistrict] = useState('');
  const [streetName, setStreetName] = useState('');
  const [buildingNo, setBuildingNo] = useState('');
  const [postalCode, setPostalCode] = useState('');

  // Step 2: Order Info
  const [orderNumber, setOrderNumber] = useState(
    () => `ORD-${Math.floor(100000 + Math.random() * 900000)}`,
  );
  const [orderDate] = useState(() =>
    new Date().toLocaleDateString(isAr ? 'ar-SA' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }),
  );
  const [orderValue, setOrderValue] = useState('150');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>('PREPAID');
  const [description, setDescription] = useState('');
  const [warehouseName, setWarehouseName] = useState('مستودع رسالة الرئيسي - الرياض');

  const [products, setProducts] = useState<ProductItem[]>([
    { id: '1', name: '', sku: '', weightKg: '1', quantity: '1', price: '150' },
  ]);
  const [packages, setPackages] = useState<PackageItem[]>([
    {
      id: '1',
      packagingType: 'box',
      lengthCm: '30',
      widthCm: '20',
      heightCm: '15',
      weightKg: '1',
    },
  ]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerateOrderNumber = () => {
    setOrderNumber(`ORD-${Math.floor(100000 + Math.random() * 900000)}`);
  };

  const handleNextStep = () => {
    if (!firstName.trim() || !phone.trim() || !city.trim()) {
      setError(
        isAr
          ? 'يرجى تعبئة الحقول المطلوبة: اسم العميل، رقم الجوال، والمدينة.'
          : 'Please fill required fields: customer name, phone, and city.',
      );
      return;
    }
    setError(null);
    setStep(2);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const totalWeight = packages.reduce(
        (sum, p) => sum + (Number(p.weightKg) || 1),
        0,
      );
      const firstPkg = packages[0] ?? {
        lengthCm: '30',
        widthCm: '20',
        heightCm: '15',
      };

      const quoteRes = await apiFetch<RateComparisonResponse>('/rates/quote', {
        method: 'POST',
        body: JSON.stringify({
          originCity: 'الرياض',
          destinationCity: city,
          actualWeightKg: String(totalWeight || 1),
          lengthCm: firstPkg.lengthCm || '30',
          widthCm: firstPkg.widthCm || '20',
          heightCm: firstPkg.heightCm || '15',
          paymentType: paymentMethod,
          declaredValue: orderValue || '0',
          codAmount: paymentMethod === 'COD' ? orderValue || '0' : '0',
        }),
      });

      const bestQuote = quoteRes.quotes?.[0];
      if (!bestQuote) {
        throw new Error(
          isAr
            ? 'لم يتم العثور على تسعيرة شحن متاحة لهذه المدينة حالياً.'
            : 'No shipping rate quote available for this destination.',
        );
      }

      const fullContactName = `${firstName} ${lastName}`.trim();
      const fullStreet =
        [streetDetails, streetName, buildingNo].filter(Boolean).join(' - ') ||
        city;

      await apiFetch<ShipmentDto>('/shipments', {
        method: 'POST',
        body: JSON.stringify({
          shippingQuoteId: bestQuote.id,
          pickupAddress: {
            contactName: warehouseName,
            phone: '+966500000001',
            city: 'الرياض',
            street: 'طريق الملك فهد',
            countryCode: 'SA',
          },
          deliveryAddress: {
            contactName: fullContactName,
            phone,
            city,
            street: fullStreet,
            district: district || shortAddress || undefined,
            postalCode: postalCode || undefined,
            countryCode: country,
          },
          deliveryLatitude: latitude ?? undefined,
          deliveryLongitude: longitude ?? undefined,
        }),
      });

      onCreated();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isAr
            ? 'تعذر إنشاء الطلب، يرجى المحاولة مرة أخرى.'
            : 'Failed to create shipment.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isAr ? 'طلب جديد' : 'New Shipment Order'}
      className="max-w-4xl max-h-[90vh] overflow-y-auto"
    >
      <div className="space-y-5">
        {/* Stepper */}
        <div className="flex items-center justify-center gap-6 rounded-full border border-[var(--shn-border)] bg-[var(--shn-bg-canvas)] px-4 py-2.5">
          <button
            type="button"
            onClick={() => setStep(1)}
            className={`inline-flex items-center gap-2 text-xs font-semibold transition-colors ${
              step === 1
                ? 'text-[var(--shn-primary)]'
                : 'text-[var(--shn-ink-muted)]'
            }`}
          >
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full border text-[11px] ${
                step === 1
                  ? 'border-[var(--shn-primary)] bg-[var(--shn-primary)] text-white'
                  : 'border-[var(--shn-secondary)] bg-[var(--shn-secondary)] text-white'
              }`}
            >
              {step > 1 ? <CheckCircle2 className="h-3.5 w-3.5" /> : '01'}
            </span>
            <span>{isAr ? 'معلومات المستلم' : 'Recipient Info'}</span>
          </button>

          <span className="text-[var(--shn-border-strong)]">&lsaquo;</span>

          <button
            type="button"
            onClick={() => (step === 2 ? setStep(2) : handleNextStep())}
            className={`inline-flex items-center gap-2 text-xs font-semibold transition-colors ${
              step === 2
                ? 'text-[var(--shn-primary)]'
                : 'text-[var(--shn-ink-muted)]'
            }`}
          >
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full border text-[11px] ${
                step === 2
                  ? 'border-[var(--shn-primary)] bg-[var(--shn-primary)] text-white'
                  : 'border-[var(--shn-border-strong)] bg-white text-[var(--shn-ink-muted)]'
              }`}
            >
              02
            </span>
            <span>{isAr ? 'معلومات الطلب' : 'Order Info'}</span>
          </button>
        </div>

        {error ? <Alert variant="danger">{error}</Alert> : null}

        {step === 1 ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--shn-ink-primary)]">
                  {isAr ? 'اسم العميل *' : 'First Name *'}
                </label>
                <Input
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder={isAr ? 'مثال: محمد' : 'e.g. Mohammed'}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--shn-ink-primary)]">
                  {isAr ? 'لقب العميل' : 'Last Name'}
                </label>
                <Input
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder={isAr ? 'مثال: العتيبي' : 'e.g. Al-Otaibi'}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--shn-ink-primary)]">
                  {isAr ? 'رقم الجوال *' : 'Phone Number *'}
                </label>
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+9665XXXXXXXX"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--shn-ink-primary)]">
                  {isAr ? 'البريد الإلكتروني' : 'Email'}
                </label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="customer@example.com"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--shn-ink-primary)]">
                  {isAr ? 'رمز العنوان المختصر' : 'Short Address Code'}
                </label>
                <Input
                  value={shortAddress}
                  onChange={(e) => setShortAddress(e.target.value)}
                  placeholder="RRRD2929"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--shn-ink-primary)]">
                  {isAr ? 'العنوان بالتفصيل *' : 'Detailed Address *'}
                </label>
                <Input
                  value={streetDetails}
                  onChange={(e) => setStreetDetails(e.target.value)}
                  placeholder={isAr ? 'الحي، الشارع، رقم المبنى' : 'District, street, building'}
                />
              </div>
            </div>

            {/* Map Toggle + Interactive Map */}
            <div className="space-y-2 rounded-[var(--shn-radius-lg)] border border-[var(--shn-border)] bg-[var(--shn-bg-canvas)] p-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--shn-ink-primary)]">
                  <MapPin className="h-4 w-4 text-[var(--shn-primary)]" />
                  {isAr ? 'العنوان من الخريطة' : 'Map Location'}
                </span>
                <button
                  type="button"
                  onClick={() => setShowMap((v) => !v)}
                  className="text-xs font-semibold text-[var(--shn-primary)] hover:underline"
                >
                  {showMap
                    ? isAr
                      ? 'إخفاء الخريطة'
                      : 'Hide Map'
                    : isAr
                      ? 'إظهار الخريطة'
                      : 'Show Map'}
                </button>
              </div>
              {showMap ? (
                <DeliveryLocationMap
                  latitude={latitude}
                  longitude={longitude}
                  onChange={(lat, lng) => {
                    setLatitude(lat);
                    setLongitude(lng);
                  }}
                  height="210px"
                />
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--shn-ink-primary)]">
                  {isAr ? 'الدولة *' : 'Country *'}
                </label>
                <Select
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  options={[
                    { value: 'SA', label: isAr ? 'المملكة العربية السعودية' : 'Saudi Arabia' },
                    { value: 'AE', label: isAr ? 'الإمارات العربية المتحدة' : 'UAE' },
                    { value: 'KW', label: isAr ? 'الكويت' : 'Kuwait' },
                  ]}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--shn-ink-primary)]">
                  {isAr ? 'المدينة *' : 'City *'}
                </label>
                <Input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder={isAr ? 'الرياض' : 'Riyadh'}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--shn-ink-primary)]">
                  {isAr ? 'اسم الحي' : 'District'}
                </label>
                <Input
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--shn-ink-primary)]">
                  {isAr ? 'اسم الشارع' : 'Street Name'}
                </label>
                <Input
                  value={streetName}
                  onChange={(e) => setStreetName(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--shn-ink-primary)]">
                  {isAr ? 'اسم/رقم العمارة' : 'Building No.'}
                </label>
                <Input
                  value={buildingNo}
                  onChange={(e) => setBuildingNo(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--shn-ink-primary)]">
                  {isAr ? 'الرمز البريدي' : 'Postal Code'}
                </label>
                <Input
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[var(--shn-border)] pt-4">
              <Button variant="outline" onClick={onClose}>
                {isAr ? 'إلغاء' : 'Cancel'}
              </Button>
              <Button onClick={handleNextStep}>
                {isAr ? 'الخطوة التالية' : 'Next Step'}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-semibold text-[var(--shn-ink-primary)]">
                    {isAr ? 'رقم الطلب *' : 'Order Number *'}
                  </label>
                  <button
                    type="button"
                    onClick={handleGenerateOrderNumber}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--shn-primary)] hover:underline"
                  >
                    <Sparkles className="h-3 w-3" />
                    {isAr ? 'توليد' : 'Generate'}
                  </button>
                </div>
                <Input
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--shn-ink-primary)]">
                  {isAr ? 'تاريخ الطلب' : 'Order Date'}
                </label>
                <Input value={orderDate} disabled />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--shn-ink-primary)]">
                  {isAr ? 'قيمة الطلب (ر.س) *' : 'Order Value (SAR) *'}
                </label>
                <Input
                  type="number"
                  value={orderValue}
                  onChange={(e) => setOrderValue(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--shn-ink-primary)]">
                  {isAr ? 'طريقة الدفع *' : 'Payment Method *'}
                </label>
                <Select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethodType)}
                  options={[
                    { value: 'PREPAID', label: isAr ? 'مدفوع مسبقاً' : 'Prepaid' },
                    { value: 'COD', label: isAr ? 'الدفع عند الاستلام (COD)' : 'Cash on Delivery' },
                  ]}
                />
              </div>
            </div>

            {/* Description + Warning */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[var(--shn-ink-primary)]">
                {isAr ? 'الوصف' : 'Description'}
              </label>
              <div className="flex items-center gap-2 rounded-[var(--shn-radius-md)] border border-[var(--shn-warning-border)] bg-[var(--shn-warning-bg)] px-3 py-2 text-xs text-[var(--shn-warning)]">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>
                  {isAr
                    ? 'تنبيه مهم: يرجى كتابة وصف دقيق لضمان التخزين المناسب وحفظ حقك في التعويض.'
                    : 'Important: Please provide an accurate description for proper handling.'}
                </span>
              </div>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={isAr ? 'محتويات الشحنة...' : 'Shipment contents...'}
              />
            </div>

            {/* Products Section */}
            <div className="space-y-3 rounded-[var(--shn-radius-lg)] border border-[var(--shn-border)] p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-[var(--shn-ink-primary)]">
                  {isAr ? 'المنتجات' : 'Products'}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setProducts((prev) => [
                      ...prev,
                      {
                        id: String(Date.now()),
                        name: '',
                        sku: '',
                        weightKg: '1',
                        quantity: '1',
                        price: '0',
                      },
                    ])
                  }
                >
                  <Plus className="h-3.5 w-3.5" />
                  {isAr ? 'إضافة عنصر' : 'Add Item'}
                </Button>
              </div>
              {products.map((prod) => (
                <div
                  key={prod.id}
                  className="grid grid-cols-2 gap-2 rounded-[var(--shn-radius-md)] bg-[var(--shn-bg-canvas)] p-3 sm:grid-cols-6"
                >
                  <Input
                    placeholder={isAr ? 'الاسم' : 'Name'}
                    value={prod.name}
                    onChange={(e) =>
                      setProducts((prev) =>
                        prev.map((p) => (p.id === prod.id ? { ...p, name: e.target.value } : p)),
                      )
                    }
                    className="sm:col-span-2"
                  />
                  <Input
                    placeholder="SKU"
                    value={prod.sku}
                    onChange={(e) =>
                      setProducts((prev) =>
                        prev.map((p) => (p.id === prod.id ? { ...p, sku: e.target.value } : p)),
                      )
                    }
                  />
                  <Input
                    type="number"
                    placeholder={isAr ? 'الوزن (كغ)' : 'Weight'}
                    value={prod.weightKg}
                    onChange={(e) =>
                      setProducts((prev) =>
                        prev.map((p) =>
                          p.id === prod.id ? { ...p, weightKg: e.target.value } : p,
                        ),
                      )
                    }
                  />
                  <Input
                    type="number"
                    placeholder={isAr ? 'الكمية' : 'Qty'}
                    value={prod.quantity}
                    onChange={(e) =>
                      setProducts((prev) =>
                        prev.map((p) =>
                          p.id === prod.id ? { ...p, quantity: e.target.value } : p,
                        ),
                      )
                    }
                  />
                  <div className="flex items-center gap-1">
                    <Input
                      type="number"
                      placeholder={isAr ? 'السعر' : 'Price'}
                      value={prod.price}
                      onChange={(e) =>
                        setProducts((prev) =>
                          prev.map((p) =>
                            p.id === prod.id ? { ...p, price: e.target.value } : p,
                          ),
                        )
                      }
                    />
                    {products.length > 1 ? (
                      <button
                        type="button"
                        onClick={() =>
                          setProducts((prev) => prev.filter((p) => p.id !== prod.id))
                        }
                        className="p-2 text-[var(--shn-danger)] hover:opacity-80"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>

            {/* Packages Section */}
            <div className="space-y-3 rounded-[var(--shn-radius-lg)] border border-[var(--shn-border)] p-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--shn-ink-primary)]">
                  <Package className="h-4 w-4 text-[var(--shn-primary)]" />
                  {isAr ? 'الطرود' : 'Packages'}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setPackages((prev) => [
                      ...prev,
                      {
                        id: String(Date.now()),
                        packagingType: 'box',
                        lengthCm: '30',
                        widthCm: '20',
                        heightCm: '15',
                        weightKg: '1',
                      },
                    ])
                  }
                >
                  <Plus className="h-3.5 w-3.5" />
                  {isAr ? 'إضافة طرد' : 'Add Package'}
                </Button>
              </div>
              {packages.map((pkg) => (
                <div
                  key={pkg.id}
                  className="grid grid-cols-2 gap-2 rounded-[var(--shn-radius-md)] bg-[var(--shn-bg-canvas)] p-3 sm:grid-cols-5"
                >
                  <Select
                    value={pkg.packagingType}
                    onChange={(e) =>
                      setPackages((prev) =>
                        prev.map((p) =>
                          p.id === pkg.id ? { ...p, packagingType: e.target.value } : p,
                        ),
                      )
                    }
                    options={[
                      { value: 'box', label: isAr ? 'صندوق' : 'Box' },
                      { value: 'bag', label: isAr ? 'كيس شحن' : 'Bag' },
                    ]}
                  />
                  <Input
                    type="number"
                    placeholder={isAr ? 'الطول' : 'Length'}
                    value={pkg.lengthCm}
                    onChange={(e) =>
                      setPackages((prev) =>
                        prev.map((p) =>
                          p.id === pkg.id ? { ...p, lengthCm: e.target.value } : p,
                        ),
                      )
                    }
                  />
                  <Input
                    type="number"
                    placeholder={isAr ? 'العرض' : 'Width'}
                    value={pkg.widthCm}
                    onChange={(e) =>
                      setPackages((prev) =>
                        prev.map((p) =>
                          p.id === pkg.id ? { ...p, widthCm: e.target.value } : p,
                        ),
                      )
                    }
                  />
                  <Input
                    type="number"
                    placeholder={isAr ? 'الارتفاع' : 'Height'}
                    value={pkg.heightCm}
                    onChange={(e) =>
                      setPackages((prev) =>
                        prev.map((p) =>
                          p.id === pkg.id ? { ...p, heightCm: e.target.value } : p,
                        ),
                      )
                    }
                  />
                  <div className="flex items-center gap-1">
                    <Input
                      type="number"
                      placeholder={isAr ? 'الوزن (كغ)' : 'Weight'}
                      value={pkg.weightKg}
                      onChange={(e) =>
                        setPackages((prev) =>
                          prev.map((p) =>
                            p.id === pkg.id ? { ...p, weightKg: e.target.value } : p,
                          ),
                        )
                      }
                    />
                    {packages.length > 1 ? (
                      <button
                        type="button"
                        onClick={() =>
                          setPackages((prev) => prev.filter((p) => p.id !== pkg.id))
                        }
                        className="p-2 text-[var(--shn-danger)] hover:opacity-80"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>

            {/* Warehouse */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--shn-ink-primary)]">
                {isAr ? 'اسم المستودع *' : 'Warehouse *'}
              </label>
              <Input
                value={warehouseName}
                onChange={(e) => setWarehouseName(e.target.value)}
              />
            </div>

            <div className="flex items-center justify-between border-t border-[var(--shn-border)] pt-4">
              <Button variant="outline" onClick={() => setStep(1)}>
                {isAr ? 'الخطوة السابقة' : 'Previous Step'}
              </Button>
              <Button onClick={handleSubmit} loading={submitting}>
                {isAr ? 'إنشاء الطلب' : 'Create Shipment'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
