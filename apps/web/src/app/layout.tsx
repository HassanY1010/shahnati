import type { Metadata } from 'next';
import { LocaleProvider } from '@/components/layout/LocaleProvider';
import { ToastProvider } from '@/components/ui/Toast';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? 'https://resala-web.onrender.com'),
  title: 'رسالة | Resala — منصة تجميع وإدارة الشحن للمتاجر',
  description:
    'أدر جميع شركات الشحن وبوالص التوصيل، قارن الأسعار الفورية، وتابع تسويات الدفع عند الاستلام (COD) والمحفظة المالية من منصة واحدة.',
  openGraph: {
    type: 'website',
    locale: 'ar_SA',
    url: 'https://resala-web.onrender.com',
    siteName: 'رسالة | RESALA',
    title: 'رسالة | منصة تجميع وإدارة الشحن للمتاجر الإلكترونية',
    description:
      'قارن أسعار الشحن الفورية، أصدر بوالص PDF، تتبع شحناتك لحظياً، واضبط محفظتك المالية وتسويات COD في منصة واحدة.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'رسالة | Resala — Enterprise Shipping Aggregation',
    description:
      'منصة رسالة لتجميع وإدارة خدمات الشحن والتوصيل في المملكة العربية السعودية.',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen font-['IBM_Plex_Sans_Arabic','Inter',sans-serif]">
        <LocaleProvider>
          <ToastProvider>{children}</ToastProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
