'use client';

import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useLocale } from '@/components/layout/LocaleProvider';

interface AuthPasswordFieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  showStrength?: boolean;
  valueForStrength?: string;
}

function getPasswordStrength(pw: string): { score: number; labelAr: string; labelEn: string; color: string } {
  if (!pw) return { score: 0, labelAr: '', labelEn: '', color: 'bg-[#E5E7EF]' };
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 12) score++;

  if (score <= 1) return { score: 1, labelAr: 'ضعيفة', labelEn: 'Weak', color: 'bg-[#DC4545]' };
  if (score === 2) return { score: 2, labelAr: 'متوسطة', labelEn: 'Fair', color: 'bg-[#F59E0B]' };
  if (score === 3) return { score: 3, labelAr: 'قوية', labelEn: 'Strong', color: 'bg-[#635BFF]' };
  return { score: 4, labelAr: 'قوية جداً', labelEn: 'Very Strong', color: 'bg-[#16A36A]' };
}

export const AuthPasswordField = React.forwardRef<HTMLInputElement, AuthPasswordFieldProps>(
  function AuthPasswordField(
    { id, label, error, hint, showStrength = false, valueForStrength = '', required, className = '', ...props },
    ref
  ) {
    const [visible, setVisible] = useState(false);
    const [capsLockOn, setCapsLockOn] = useState(false);
    const { locale } = useLocale();
    const isAr = locale === 'ar';

    const handleKeyEvent = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (typeof e.getModifierState === 'function') {
        setCapsLockOn(e.getModifierState('CapsLock'));
      }
    };

    const errorId = `${id}-error`;
    const hintId = `${id}-hint`;
    const describedBy = error ? errorId : hint ? hintId : undefined;
    const strength = showStrength ? getPasswordStrength(valueForStrength) : null;

    return (
      <div className="space-y-1.5">
        <label htmlFor={id} className="block text-sm font-semibold text-[#172033]">
          {label}
          {required ? (
            <span className="ms-1 text-[#DC4545]" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>

        <div className="relative">
          <input
            ref={ref}
            id={id}
            type={visible ? 'text' : 'password'}
            onKeyDown={handleKeyEvent}
            onKeyUp={handleKeyEvent}
            aria-invalid={Boolean(error)}
            aria-describedby={describedBy}
            required={required}
            className={`h-11 w-full rounded-xl border bg-white pe-11 ps-3.5 text-sm text-[#172033] placeholder:text-[#667085]/70 transition-all duration-150 focus:outline-none disabled:cursor-not-allowed disabled:bg-[#F7F8FC] disabled:text-[#667085] ${
              error
                ? 'border-[#DC4545] focus:border-[#DC4545] focus:ring-4 focus:ring-[#DC4545]/12'
                : 'border-[#E5E7EF] hover:border-[#CBD5E1] focus:border-[#635BFF] focus:ring-4 focus:ring-[#635BFF]/12'
            } ${className}`}
            {...props}
          />
          <button
            type="button"
            onClick={() => setVisible((prev) => !prev)}
            aria-label={
              visible
                ? isAr
                  ? 'إخفاء كلمة المرور'
                  : 'Hide password'
                : isAr
                  ? 'إظهار كلمة المرور'
                  : 'Show password'
            }
            aria-pressed={visible}
            className="absolute inset-y-0 end-1.5 my-auto flex h-8 w-8 items-center justify-center rounded-lg text-[#667085] transition-colors hover:bg-[#F7F8FC] hover:text-[#172033] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF]"
          >
            {visible ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>

        {showStrength && valueForStrength.length > 0 && strength ? (
          <div className="pt-1">
            <div className="flex gap-1.5">
              {[1, 2, 3, 4].map((step) => (
                <div
                  key={step}
                  className={`h-1 flex-1 rounded-full transition-colors duration-200 ${
                    step <= strength.score ? strength.color : 'bg-[#E5E7EF]'
                  }`}
                />
              ))}
            </div>
            <p className="mt-1 text-[11px] font-medium text-[#667085]">
              {isAr ? `قوة كلمة المرور: ${strength.labelAr}` : `Password strength: ${strength.labelEn}`}
            </p>
          </div>
        ) : null}

        {capsLockOn ? (
          <p className="text-[11px] font-medium text-amber-600">
            {isAr ? 'تنبيه: مفتاح الأحرف الكبيرة (Caps Lock) مفعّل' : 'Caps Lock is on'}
          </p>
        ) : null}

        {error ? (
          <p id={errorId} role="alert" className="text-xs font-medium text-[#DC4545]">
            {error}
          </p>
        ) : hint ? (
          <p id={hintId} className="text-xs text-[#667085]">
            {hint}
          </p>
        ) : null}
      </div>
    );
  }
);
