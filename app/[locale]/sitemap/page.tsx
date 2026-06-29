import React from 'react';
import { Link } from '@/i18n/routing';
import { ArrowLeft, FileText } from 'lucide-react';

export const metadata = {
  title: 'Sitemap - najhi pro',
  description: 'Complete directory of tools and pages on najhi pro.',
};

export default function SitemapPage() {
  const categories = [
    {
      title: "Organize & Optimize PDF",
      links: [
        { name: "Merge PDF", href: "/merge-pdf" },
        { name: "Split PDF", href: "/split-pdf" },
        { name: "Compress PDF", href: "/compress-pdf" },
        { name: "Organize PDF", href: "/organize-pdf" },
        { name: "Rotate PDF", href: "/rotate-pdf" },
        { name: "Crop PDF", href: "/crop-pdf" },
      ]
    },
    {
      title: "Convert To PDF",
      links: [
        { name: "Word to PDF", href: "/word-to-pdf" },
        { name: "PowerPoint to PDF", href: "/powerpoint-to-pdf" },
        { name: "Excel to PDF", href: "/excel-to-pdf" },
        { name: "JPG to PDF", href: "/jpg-to-pdf" },
        { name: "HTML to PDF", href: "/html-to-pdf" },
      ]
    },
    {
      title: "Convert From PDF",
      links: [
        { name: "PDF to Word", href: "/pdf-to-word" },
        { name: "PDF to PowerPoint", href: "/pdf-to-powerpoint" },
        { name: "PDF to Excel", href: "/pdf-to-excel" },
        { name: "PDF to JPG", href: "/pdf-to-jpg" },
        { name: "PDF to PDF/A", href: "/pdf-to-pdf-a" },
      ]
    },
    {
      title: "Edit & Security",
      links: [
        { name: "Edit PDF", href: "/edit-pdf" },
        { name: "Page Numbers", href: "/page-numbers" },
        { name: "Add Watermark", href: "/add-watermark" },
        { name: "Sign PDF", href: "/sign-pdf" },
        { name: "Protect PDF", href: "/protect-pdf" },
        { name: "Unlock PDF", href: "/unlock-pdf" },
        { name: "Redact PDF", href: "/redact-pdf" },
      ]
    },
    {
      title: "Company & Legal",
      links: [
        { name: "About Us", href: "/about-us" },
        { name: "Contact Us", href: "/contact-us" },
        { name: "Help Center", href: "/help-center" },
        { name: "Privacy Policy", href: "/privacy-policy" },
        { name: "Cookie Policy", href: "/cookie-policy" },
        { name: "Terms of Use", href: "/terms-of-use" },
        { name: "GDPR Compliance", href: "/gdpr-compliance" },
      ]
    }
  ];

  return (
    <div className="flex-grow flex flex-col items-center bg-[#fdfdfc] min-h-screen">
      <main className="w-full max-w-5xl px-4 md:px-8 py-16 md:py-24">
        <div className="mb-8">
          <Link href="/" className="inline-flex items-center text-sm font-medium text-blue-600 hover:text-blue-700 transition-colors">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Link>
        </div>
        
        <div className="mb-16">
          <h1 className="text-3xl md:text-5xl font-bold text-slate-900 mb-6 tracking-tight">Site Directory</h1>
          <p className="text-lg text-slate-500">
            A comprehensive list of all tools and pages available on najhi pro.
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-12">
          {categories.map((category, idx) => (
            <div key={idx} className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm">
              <h2 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-500" />
                {category.title}
              </h2>
              <ul className="space-y-3">
                {category.links.map((link, linkIdx) => (
                  <li key={linkIdx}>
                    <Link 
                      href={link.href}
                      className="text-slate-600 hover:text-blue-600 font-medium transition-colors"
                    >
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
