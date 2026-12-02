'use client';

import React, { useMemo, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { useLocale } from '@/components/layout/LocaleProvider';

export interface CountryOption {
  code: string;
  dial: string;
  flag: string;
  nameAr: string;
  nameEn: string;
}

export const COUNTRIES: CountryOption[] = [
  { code: 'SA', dial: '+966', flag: '🇸🇦', nameAr: 'السعودية', nameEn: 'Saudi Arabia' },
  { code: 'AE', dial: '+971', flag: '🇦🇪', nameAr: 'الإمارات', nameEn: 'UAE' },
  { code: 'KW', dial: '+965', flag: '🇰🇼', nameAr: 'الكويت', nameEn: 'Kuwait' },
  { code: 'BH', dial: '+973', flag: '🇧🇭', nameAr: 'البحرين', nameEn: 'Bahrain' },
  { code: 'QA', dial: '+974', flag: '🇶🇦', nameAr: 'قطر', nameEn: 'Qatar' },
  { code: 'OM', dial: '+968', flag: '🇴🇲', nameAr: 'عُمان', nameEn: 'Oman' },
  { code: 'EG', dial: '+20', flag: '🇪🇬', nameAr: 'مصر', nameEn: 'Egypt' },
  { code: 'JO', dial: '+962', flag: '🇯🇴', nameAr: 'الأردن', nameEn: 'Jordan' },
  { code: 'GB', dial: '+44', flag: '🇬🇧', nameAr: 'المملكة المتحدة', nameEn: 'United Kingdom' },
  { code: 'US', dial: '+1', flag: '🇺🇸', nameAr: 'الولايات المتحدة', nameEn: 'United States' },
];

interface AuthPhoneFieldProps {
  id: string;
  label: string;
  optionalText?: string;
  value: string;
  onChange: (fullPhone: string) => void;
  onBlur?: () => void;
  error?: string;
  disabled?: boolean;
}

export function AuthPhoneField({
  id,
  label,
  optionalText,
  value,
  onChange,
  onBlur,
  error,
  disabled,
}: AuthPhoneFieldProps) {
  const { locale } = useLocale();
  const isAr = locale === 'ar';
  const [selectedCountry, setSelectedCountry] = useState<CountryOption>(COUNTRIES[0]!);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [localNumber, setLocalNumber] = useState('');

  const filteredCountries = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return COUNTRIES;
    return COUNTRIES.filter(
      (c) =>
        c.nameAr.includes(q) ||
        c.nameEn.toLowerCase().includes(q) ||
        c.dial.includes(q) ||
        c.code.toLowerCase().includes(q),
    );
  }, [search]);

  const handleLocalChange = (raw: string) => {
    const cleaned = raw.replace(/[^\d\s-]/g, '');
    setLocalNumber(cleaned);
    const digitsOnly = cleaned.replace(/\D/g, '').replace(/^0+/, '');
    onChange(digitsOnly ? `${selectedCountry.dial}${digitsOnly}` : '');
  };

  const handleSelectCountry = (country: CountryOption) => {
    setSelectedCountry(country);
    setDropdownOpen(false);
    setSearch('');
    const digitsOnly = localNumber.replace(/\D/g, '').replace(/^0+/, '');
    onChange(digitsOnly ? `${country.dial}${digitsOnly}` : '');
  };

  const errorId = `${id}-error`;

  return (
    <div className="relative space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="block text-sm font-semibold text-[#172033]">
          {label}
        </label>
        {optionalText ? (
          <span className="text-[11px] font-medium text-[#667085]">{optionalText}</span>
        ) : null}
      </div>

      <div
        className={`flex h-11 w-full items-center overflow-hidden rounded-xl border bg-white transition-all duration-150 ${
          error
            ? 'border-[#DC4545] focus-within:border-[#DC4545] focus-within:ring-4 focus-within:ring-[#DC4545]/12'
            : 'border-[#E5E7EF] hover:border-[#CBD5E1] focus-within:border-[#635BFF] focus-within:ring-4 focus-within:ring-[#635BFF]/12'
        } ${disabled ? 'cursor-not-allowed bg-[#F7F8FC] opacity-75' : ''}`}
      >
        <button
          type="button"
          disabled={disabled}
          onClick={() => setDropdownOpen((prev) => !prev)}
          aria-expanded={dropdownOpen}
          aria-label={isAr ? 'اختر الدولة' : 'Select country'}
          className="flex h-full shrink-0 items-center gap-1.5 border-e border-[#E5E7EF] bg-[#F7F8FC] px-3 text-xs font-semibold text-[#172033] transition-colors hover:bg-[#EEF0F6] focus:outline-none"
        >
          <span className="text-base leading-none" aria-hidden="true">
            {selectedCountry.flag}
          </span>
          <span dir="ltr" className="tabular-nums">
            {selectedCountry.dial}
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-[#667085]" aria-hidden="true" />
        </button>

        <input
          id={id}
          type="tel"
          dir="ltr"
          value={localNumber || (value.startsWith(selectedCountry.dial) ? value.slice(selectedCountry.dial.length) : '')}
          onChange={(e) => handleLocalChange(e.target.value)}
          onBlur={onBlur}
          disabled={disabled}
          placeholder="5X XXX XXXX"
          autoComplete="tel-national"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className={`h-full w-full bg-transparent px-3.5 text-sm text-[#172033] placeholder:text-[#667085]/70 focus:outline-none ${
            isAr ? 'text-right' : 'text-left'
          }`}
        />
      </div>

      {dropdownOpen ? (
        <div className="absolute z-30 mt-1 w-full rounded-xl border border-[#E5E7EF] bg-white p-2 shadow-lg">
          <div className="relative mb-2">
            <Search className="pointer-events-none absolute inset-y-0 start-2.5 my-auto h-3.5 w-3.5 text-[#667085]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAr ? 'ابحث عن الدولة أو الرمز...' : 'Search country or code...'}
              className="h-9 w-full rounded-lg border border-[#E5E7EF] bg-[#F7F8FC] pe-3 ps-8 text-xs text-[#172033] placeholder:text-[#667085]/70 focus:border-[#635BFF] focus:outline-none"
            />
          </div>
          <ul className="max-h-48 overflow-y-auto divide-y divide-[#F1F5F9]">
            {filteredCountries.map((c) => (
              <li key={c.code}>
                <button
                  type="button"
                  onClick={() => handleSelectCountry(c)}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs transition-colors hover:bg-[#F7F8FC] ${
                    c.code === selectedCountry.code ? 'bg-[#635BFF]/8 font-semibold text-[#635BFF]' : 'text-[#172033]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="text-base leading-none">{c.flag}</span>
                    <span>{isAr ? c.nameAr : c.nameEn}</span>
                  </span>
                  <span dir="ltr" className="tabular-nums text-[#667085]">
                    {c.dial}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-[#DC4545]">
          {error}
        </p>
      ) : null}
    </div>
  );
}
