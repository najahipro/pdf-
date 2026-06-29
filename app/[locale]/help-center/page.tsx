import React from 'react';
import { Link } from '@/i18n/routing';
import { ArrowLeft, ChevronDown } from 'lucide-react';

export const metadata = {
  title: 'Help Center - najhi pro',
  description: 'Frequently asked questions and support for najhi pro.',
};

export default function HelpCenterPage() {
  const faqs = [
    {
      q: "Are my files safe?",
      a: "Yes, absolutely. We use 256-bit TLS/SSL encryption for all transfers. Your files are processed statelessly in-memory and are never viewed by humans. They are completely deleted from our servers automatically within 2 hours of processing."
    },
    {
      q: "Is there a file size limit?",
      a: "Currently, we support generous limits of up to 50MB per PDF document and up to 20MB per image file. This accommodates over 99% of all standard business requirements."
    },
    {
      q: "Do I need to install any software?",
      a: "No. najhi pro is a 100% web-based utility. You can process your files directly from your browser on any modern device (Windows, Mac, Linux, iOS, or Android) without installing anything."
    },
    {
      q: "Are the tools completely free to use?",
      a: "Yes, our core file conversion and utility tools are entirely free to use. We support the platform through non-intrusive, privacy-compliant advertising."
    }
  ];

  return (
    <div className="flex-grow flex flex-col items-center bg-[#fdfdfc] min-h-screen">
      <main className="w-full max-w-4xl px-4 md:px-8 py-16 md:py-24">
        <div className="mb-8">
          <Link href="/" className="inline-flex items-center text-sm font-medium text-blue-600 hover:text-blue-700 transition-colors">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Link>
        </div>
        
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h1 className="text-3xl md:text-5xl font-bold text-slate-900 mb-6 tracking-tight">Help Center</h1>
          <p className="text-lg text-slate-500">
            Find answers to common questions about our platform, document security, and features.
          </p>
        </div>
        
        <div className="space-y-4">
          {faqs.map((faq, index) => (
            <details key={index} className="group border border-slate-200 rounded-2xl bg-white overflow-hidden [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer items-center justify-between gap-1.5 p-5 md:p-6 text-slate-900 font-semibold bg-slate-50/50 hover:bg-slate-50 transition-colors">
                <span className="text-base md:text-lg pr-4">{faq.q}</span>
                <ChevronDown className="w-5 h-5 transition duration-300 group-open:-rotate-180 text-slate-400 flex-shrink-0" />
              </summary>
              <div className="p-5 md:p-6 pt-0 md:pt-0 text-sm md:text-base text-slate-600 leading-relaxed border-t border-slate-100 mt-4">
                {faq.a}
              </div>
            </details>
          ))}
        </div>
        
        <div className="mt-16 text-center">
          <p className="text-slate-600 mb-4">Can't find what you're looking for?</p>
          <Link href="/contact-us" className="inline-flex bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-8 rounded-xl transition-colors">
            Contact Support
          </Link>
        </div>
      </main>
    </div>
  );
}
