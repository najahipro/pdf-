import type { Metadata } from 'next';
import PDFVisualEditor from '@/components/PDFVisualEditor';

export const metadata: Metadata = {
  title: 'Fill PDF Forms Online Free — Type in Any PDF Field | NajahiPro',
  description: 'Fill out any PDF form directly in your browser without Adobe Acrobat. Click, type, and download your completed form instantly. Free and no signup required.',
  keywords: ['fill pdf online', 'fill pdf form free', 'type in pdf', 'pdf form filler', 'complete pdf form'],
  openGraph: {
    title: 'Fill PDF Forms Free Online — NajahiPro',
    description: 'Type into any PDF form field online. No Acrobat needed, no signup, completely free.',
    type: 'website',
  },
};

export default function FillPdfPage() {
  return <PDFVisualEditor mode="fill" />;
}
