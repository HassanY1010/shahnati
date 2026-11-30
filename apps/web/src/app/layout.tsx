import type { Metadata } from 'next';
import { Cairo, Inter } from 'next/font/google';
import { LocaleProvider } from '@/components/layout/LocaleProvider';
import { ToastProvider } from '@/components/ui/Toast';
import './globals.css';

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-arabic',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-latin',
  display: 'swap',
});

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
    <html
      lang="ar"
      dir="rtl"
      className={`${cairo.variable} ${inter.variable}`}
    >
      <body className="min-h-screen font-[family-name:var(--font-arabic),var(--font-latin),sans-serif]">
        <LocaleProvider>
          <ToastProvider>{children}</ToastProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
