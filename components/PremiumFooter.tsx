"use client";

import { Link } from "@/i18n/routing";
import { ShieldCheck, Clock, Lock, Mail, FileText, Info, Scale, BookOpen } from "lucide-react";

const trustBadges = [
  { icon: <ShieldCheck className="w-4 h-4" />, text: "SSL Encrypted" },
  { icon: <Clock className="w-4 h-4" />,       text: "Files auto-deleted after 2 hours" },
  { icon: <Lock className="w-4 h-4" />,         text: "100% Secure Processing" },
  { icon: <FileText className="w-4 h-4" />,     text: "No account required" },
];

const columns = [
  {
    heading: "Product",
    links: [
      { label: "Merge PDF",          href: "/merge-pdf" },
      { label: "Split PDF",          href: "/split-pdf" },
      { label: "Compress PDF",       href: "/compress-pdf" },
      { label: "Edit PDF",           href: "/edit-pdf" },
      { label: "PDF to Word",        href: "/pdf-to-word" },
      { label: "Word to PDF",        href: "/word-to-pdf" },
      { label: "PDF to Excel",       href: "/pdf-to-excel" },
      { label: "Excel to PDF",       href: "/excel-to-pdf" },
    ],
  },
  {
    heading: "Solutions",
    links: [
      { label: "Image Tools",        href: "/compress-image" },
      { label: "Compress Image",     href: "/compress-image" },
      { label: "Convert Image",      href: "/convert-image" },
      { label: "Resize Image",       href: "/resize-image" },
      { label: "Protect PDF",        href: "/protect-pdf" },
      { label: "Sign PDF",           href: "/sign-pdf" },
      { label: "Watermark PDF",      href: "/add-watermark" },
      { label: "HTML to PDF",        href: "/html-to-pdf" },
    ],
  },
  {
    heading: "Legal",
    links: [
      { label: "Privacy Policy",     href: "/privacy-policy" },
      { label: "Terms & Conditions", href: "/terms-of-use" },
      { label: "Terms of Service",   href: "/terms-of-service" },
      { label: "Cookie Policy",      href: "/cookie-policy" },
      { label: "GDPR Compliance",    href: "/gdpr-compliance" },
    ],
  },
  {
    heading: "Company",
    links: [
      { label: "About Us",           href: "/about-us" },
      { label: "Contact Us",         href: "/contact-us" },
      { label: "Blog",               href: "/coming-soon" },
      { label: "Help Center",        href: "/help-center" },
      { label: "Sitemap",            href: "/sitemap" },
    ],
  },
];

export default function PremiumFooter() {
  return (
    <footer
      className="w-full"
      style={{ background: "linear-gradient(180deg, #0F172A 0%, #0B1120 100%)" }}
    >
      {/* Trust Badges Bar */}
      <div className="border-b border-white/[0.06]">
        <div className="max-w-7xl mx-auto px-6 md:px-10 py-5 flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
          {trustBadges.map((badge) => (
            <div
              key={badge.text}
              className="flex items-center gap-2 text-xs font-medium text-slate-400"
            >
              <span className="text-emerald-400">{badge.icon}</span>
              {badge.text}
            </div>
          ))}
        </div>
      </div>

      {/* Main Footer Grid */}
      <div className="max-w-7xl mx-auto px-6 md:px-10 pt-14 pb-10">
        {/* Brand + columns */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-10 md:gap-8">
          {/* Brand column */}
          <div className="col-span-2 md:col-span-1 flex flex-col gap-4">
            <div className="flex items-center gap-2">
              {/* Logo mark */}
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center"
                style={{ background: "linear-gradient(135deg, #3B82F6, #6366F1)" }}
              >
                <FileText className="w-4 h-4 text-white" />
              </div>
              <span className="text-white font-bold text-lg tracking-tight">najhi pro</span>
            </div>
            <p className="text-slate-500 text-sm leading-relaxed max-w-[220px]">
              The professional-grade file utility platform trusted by thousands of users worldwide.
            </p>
            {/* Social / contact quick links */}
            <div className="flex items-center gap-3 mt-1">
              <a
                href="mailto:contact@najhipro.com"
                aria-label="Email us"
                className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 hover:text-blue-400 hover:border-blue-500/40 transition-all"
              >
                <Mail className="w-4 h-4" />
              </a>
              <a
                href="/privacy-policy"
                aria-label="Privacy"
                className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 hover:text-blue-400 hover:border-blue-500/40 transition-all"
              >
                <Scale className="w-4 h-4" />
              </a>
              <a
                href="/about-us"
                aria-label="About"
                className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 hover:text-blue-400 hover:border-blue-500/40 transition-all"
              >
                <Info className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Link columns */}
          {columns.map((col) => (
            <div key={col.heading} className="flex flex-col gap-3">
              <h3 className="text-white text-xs font-semibold tracking-widest uppercase mb-1">
                {col.heading}
              </h3>
              <ul className="flex flex-col gap-2.5">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-slate-500 text-sm hover:text-slate-200 transition-colors duration-200"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Divider */}
        <div className="mt-12 border-t border-white/[0.06] pt-6 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-slate-600">
          <span>© {new Date().getFullYear()} najhi pro. All rights reserved.</span>
          <div className="flex items-center gap-5">
            <Link href="/privacy-policy" className="hover:text-slate-400 transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms-of-use" className="hover:text-slate-400 transition-colors">
              Terms &amp; Conditions
            </Link>
            <Link href="/contact-us" className="hover:text-slate-400 transition-colors">
              Contact Us
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
