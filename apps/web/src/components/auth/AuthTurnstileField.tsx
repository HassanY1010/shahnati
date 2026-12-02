'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, ShieldCheck } from 'lucide-react';
import { useLocale } from '@/components/layout/LocaleProvider';

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          theme?: 'light' | 'dark' | 'auto';
          language?: string;
          callback: (token: string) => void;
          'expired-callback'?: () => void;
          'error-callback'?: () => void;
        },
      ) => string;
      reset: (widgetId: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

interface AuthTurnstileFieldProps {
  onTokenChange: (token: string) => void;
  error?: string;
}

export function AuthTurnstileField({ onTokenChange, error }: AuthTurnstileFieldProps) {
  const { locale } = useLocale();
  const isAr = locale === 'ar';
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [verified, setVerified] = useState(false);

  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();

  useEffect(() => {
    if (!siteKey || !containerRef.current) return;

    let cancelled = false;

    const renderWidget = () => {
      if (cancelled || !containerRef.current || !window.turnstile) return;
      if (widgetIdRef.current) {
        window.turnstile.remove(widgetIdRef.current);
      }
      widgetIdRef.current = window.turnstile.render(containerRef.current, {
        sitekey: siteKey,
        theme: 'light',
        language: isAr ? 'ar' : 'en',
        callback: (token: string) => {
          setVerified(true);
          setStatusMessage(null);
          onTokenChange(token);
        },
        'expired-callback': () => {
          setVerified(false);
          onTokenChange('');
          setStatusMessage(
            isAr ? 'انتهت صلاحية التحقق، يرجى المحاولة مرة أخرى.' : 'Verification expired. Please try again.',
          );
        },
        'error-callback': () => {
          setVerified(false);
          onTokenChange('');
          setStatusMessage(
            isAr ? 'تعذر إتمام التحقق الأمني، يرجى إعادة المحاولة.' : 'Security verification failed. Please retry.',
          );
        },
      });
    };

    if (window.turnstile) {
      renderWidget();
    } else {
      const existingScript = document.querySelector<HTMLScriptElement>(
        'script[src*="challenges.cloudflare.com/turnstile"]',
      );
      if (existingScript) {
        existingScript.addEventListener('load', renderWidget);
      } else {
        const script = document.createElement('script');
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async = true;
        script.defer = true;
        script.addEventListener('load', renderWidget);
        document.head.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
      if (widgetIdRef.current && window.turnstile) {
        window.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      }
    };
  }, [siteKey, isAr, onTokenChange]);

  if (!siteKey) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-800">
        <div className="flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {isAr
              ? 'التحقق الأمني (Cloudflare Turnstile) غير مفعّل: يرجى ضبط NEXT_PUBLIC_TURNSTILE_SITE_KEY في متغيرات البيئة.'
              : 'Security verification (Cloudflare Turnstile) is not configured: set NEXT_PUBLIC_TURNSTILE_SITE_KEY.'}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <div ref={containerRef} className="min-h-[65px]" />
      {verified ? (
        <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#16A36A]">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isAr ? 'تم التحقق الأمني بنجاح' : 'Security verification complete'}</span>
        </p>
      ) : null}
      {statusMessage || error ? (
        <p role="alert" className="text-xs font-medium text-[#DC4545]">
          {statusMessage || error}
        </p>
      ) : null}
    </div>
  );
}
