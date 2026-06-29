import {NextIntlClientProvider} from 'next-intl';
import {getMessages} from 'next-intl/server';
import {notFound} from 'next/navigation';
import {routing} from '@/i18n/routing';
import '../globals.css'; // Assuming globals.css is in app/globals.css
import { Inter } from "next/font/google";

const inter = Inter({ subsets: ["latin"] });

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

export const metadata = {
  title: 'najhi pro - File Conversion Utility',
  description: 'Convert, merge, and compress your files quickly and easily.',
};

import Navbar from '@/components/Navbar';
import PremiumFooter from '@/components/PremiumFooter';
import GlobalDownloadModal from '@/components/GlobalDownloadModal';

export default async function LocaleLayout({
  children,
  params
}: {
  children: React.ReactNode;
  params: Promise<{locale: string}>;
}) {
  const {locale} = await params;
  
  if (!routing.locales.includes(locale as any)) {
    notFound();
  }

  const messages = await getMessages();

  return (
    <html lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'}>
      <body className={`${inter.className} bg-[#FAF9F6] text-slate-900 min-h-screen flex flex-col`}>
        <NextIntlClientProvider messages={messages}>
          <Navbar />
          {children}
          <PremiumFooter />
          <GlobalDownloadModal />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
