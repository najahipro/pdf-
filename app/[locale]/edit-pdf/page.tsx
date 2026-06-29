import type { Metadata } from 'next';
import PDFVisualEditor from '@/components/PDFVisualEditor';

export const metadata: Metadata = {
  title: 'Edit PDF Online Free — Annotate, Draw & Sign | NajahiPro',
  description: 'Edit PDF files directly in your browser for free. Draw, annotate, add text, images, and signatures to any PDF without uploading to a server. 100% private and secure.',
  keywords: ['edit pdf online', 'annotate pdf', 'draw on pdf', 'free pdf editor'],
  openGraph: {
    title: 'Edit PDF Online Free — NajahiPro',
    description: 'Edit, annotate, and draw on any PDF directly in your browser. No signup required.',
    type: 'website',
  },
};

export default function EditPdfPage() {
  return <PDFVisualEditor mode="edit" />;
}
