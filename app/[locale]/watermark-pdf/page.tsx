import type { Metadata } from 'next';
import PDFVisualEditor from '@/components/PDFVisualEditor';

export const metadata: Metadata = {
  title: 'Add Watermark to PDF Online Free — Stamp Any Document | NajahiPro',
  description: 'Add a custom text watermark to your PDF instantly. Set diagonal placement, adjust opacity, and protect your documents from unauthorized use — all for free in your browser.',
  keywords: ['add watermark to pdf', 'pdf watermark online', 'stamp pdf free', 'watermark pdf text', 'protect pdf watermark'],
  openGraph: {
    title: 'Add Watermark to PDF Free — NajahiPro',
    description: 'Stamp a diagonal text watermark on any PDF online. No upload needed, 100% private.',
    type: 'website',
  },
};

export default function WatermarkPdfPage() {
  return <PDFVisualEditor mode="watermark" />;
}
