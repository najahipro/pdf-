"use client";

import React, { useState, useEffect, useRef } from 'react';
import { Link, usePathname } from '@/i18n/routing';
import { 
  Menu, X, ChevronDown, FileOutput, Scissors, Minimize2, 
  FileText, Presentation, Table, Type, Edit3, ImageIcon, 
  FileImage, ListOrdered, Droplet, RotateCw, Globe, Unlock, 
  Lock, LayoutGrid, Wrench, Minimize, RefreshCw, Maximize, 
  PenTool, Crop, Archive, Camera, GitCompare, EyeOff, Info,
  Languages
} from 'lucide-react';

// Define categories and their tools
const organizeTools = [
  { href: '/merge-pdf', title: 'Merge PDF', desc: 'Combine multiple PDFs into one.', icon: FileOutput },
  { href: '/split-pdf', title: 'Split PDF', desc: 'Extract specific pages into new files.', icon: Scissors },
  { href: '/organize-pdf', title: 'Organize PDF', desc: 'Reorder, add, or delete pages.', icon: LayoutGrid },
  { href: '/rotate-pdf', title: 'Rotate PDF', desc: 'Rotate pages clockwise or counter-clockwise.', icon: RotateCw },
  { href: '/crop-pdf', title: 'Crop PDF', desc: 'Crop margins of your documents.', icon: Crop },
  { href: '/compare-pdf', title: 'Compare PDF', desc: 'Show side-by-side comparison.', icon: GitCompare }
];

const optimizeTools = [
  { href: '/compress-pdf', title: 'Compress PDF', desc: 'Reduce PDF file size.', icon: Minimize2 },
  { href: '/repair-pdf', title: 'Repair PDF', desc: 'Recover data from corrupted PDFs.', icon: Wrench }
];

const convertToTools = [
  { href: '/word-to-pdf', title: 'Word to PDF', desc: 'Convert DOC/DOCX to PDF.', icon: Type },
  { href: '/powerpoint-to-pdf', title: 'PowerPoint to PDF', desc: 'Convert PPT/PPTX to PDF.', icon: Presentation },
  { href: '/excel-to-pdf', title: 'Excel to PDF', desc: 'Convert XLS/XLSX to PDF.', icon: Table },
  { href: '/jpg-to-pdf', title: 'JPG to PDF', desc: 'Convert JPG images to PDF.', icon: FileImage },
  { href: '/html-to-pdf', title: 'HTML to PDF', desc: 'Convert webpages to PDF.', icon: Globe },
  { href: '/scan-to-pdf', title: 'Scan to PDF', desc: 'Capture scans directly to browser.', icon: Camera }
];

const convertFromTools = [
  { href: '/pdf-to-word', title: 'PDF to Word', desc: 'Convert PDF to editable DOCX.', icon: FileText },
  { href: '/pdf-to-powerpoint', title: 'PDF to PowerPoint', desc: 'Convert PDF to PPT slideshows.', icon: Presentation },
  { href: '/pdf-to-excel', title: 'PDF to Excel', desc: 'Extract PDF data to XLS tables.', icon: Table },
  { href: '/pdf-to-jpg', title: 'PDF to JPG', desc: 'Convert PDF pages to JPG images.', icon: ImageIcon },
  { href: '/pdf-to-pdf-a', title: 'PDF to PDF/A', desc: 'Convert to PDF/A for archiving.', icon: Archive }
];

const editTools = [
  { href: '/edit-pdf', title: 'Edit PDF', desc: 'Add text, shapes, and notes.', icon: Edit3 },
  { href: '/page-numbers', title: 'Page Numbers', desc: 'Add customizable headers & footers.', icon: ListOrdered },
  { href: '/add-watermark', title: 'Add Watermark', desc: 'Stamp text or image watermarks.', icon: Droplet },
  { href: '/sign-pdf', title: 'Sign PDF', desc: 'Add electronic signatures.', icon: PenTool }
];

const securityTools = [
  { href: '/protect-pdf', title: 'Protect PDF', desc: 'Encrypt PDF with passwords.', icon: Lock },
  { href: '/unlock-pdf', title: 'Unlock PDF', desc: 'Remove password and restrictions.', icon: Unlock },
  { href: '/redact-pdf', title: 'Redact PDF', desc: 'Permanently black out info.', icon: EyeOff }
];

const imageTools = [
  { href: '/compress-image', title: 'Compress Image', desc: 'Reduce photo file size.', icon: Minimize },
  { href: '/convert-image', title: 'Convert Image', desc: 'Convert between JPG, PNG, WEBP.', icon: RefreshCw },
  { href: '/resize-image', title: 'Resize Image', desc: 'Adjust dimension of images.', icon: Maximize }
];

export default function Navbar() {
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileAccordion, setMobileAccordion] = useState<string | null>(null);
  const pathname = usePathname();
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setActiveDropdown(null);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Close menus on page change
  useEffect(() => {
    setActiveDropdown(null);
    setMobileMenuOpen(false);
  }, [pathname]);

  const toggleDropdown = (menu: string) => {
    if (activeDropdown === menu) {
      setActiveDropdown(null);
    } else {
      setActiveDropdown(menu);
    }
  };

  const toggleMobileAccordion = (category: string) => {
    if (mobileAccordion === category) {
      setMobileAccordion(null);
    } else {
      setMobileAccordion(category);
    }
  };

  return (
    <header ref={dropdownRef} className="w-full bg-[#FAF9F6] border-b border-slate-200/80 sticky top-0 z-50 transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-3.5 flex justify-between items-center">
        {/* Left Side: Logo */}
        <Link href="/" className="text-xl md:text-2xl font-extrabold text-blue-600 tracking-tight flex items-center gap-1.5 focus:outline-none">
          <span>najhi</span><span className="text-slate-900 font-bold">pro</span>
        </Link>

        {/* Center: Desktop Navigation */}
        <nav className="hidden lg:flex items-center space-x-1">
          {/* PDF Tools Dropdown Trigger */}
          <div className="relative">
            <button
              onClick={() => toggleDropdown('pdf')}
              onMouseEnter={() => setActiveDropdown('pdf')}
              className={`flex items-center gap-1 px-4 py-2 text-sm font-semibold rounded-full transition-all focus:outline-none ${
                activeDropdown === 'pdf' ? 'bg-slate-100 text-blue-600' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              All
              <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${activeDropdown === 'pdf' ? 'rotate-180' : ''}`} />
            </button>

            {/* Mega Dropdown Panel */}
            {activeDropdown === 'pdf' && (
              <div 
                className="absolute left-1/2 -translate-x-[42%] top-[calc(100%+8px)] w-[960px] bg-white border border-slate-200 rounded-3xl p-8 shadow-[0_20px_50px_rgba(0,0,0,0.08)] grid grid-cols-4 gap-x-8 gap-y-6 transition-all duration-200"
                onMouseLeave={() => setActiveDropdown(null)}
              >
                {/* Column 1: Organize & Optimize */}
                <div>
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-3 px-2 border-l-2 border-blue-500">Organize & Optimize</div>
                  <div className="flex flex-col gap-1">
                    {organizeTools.map((t) => (
                      <Link key={t.href} href={t.href} className="group flex items-start gap-3 p-2 rounded-xl hover:bg-slate-50 transition-colors">
                        <t.icon className="w-4 h-4 text-slate-400 mt-0.5 group-hover:text-blue-600 transition-colors shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors">{t.title}</div>
                          <div className="text-[10px] text-slate-400 truncate mt-0.5">{t.desc}</div>
                        </div>
                      </Link>
                    ))}
                    <div className="h-px bg-slate-100 my-1"></div>
                    {optimizeTools.map((t) => (
                      <Link key={t.href} href={t.href} className="group flex items-start gap-3 p-2 rounded-xl hover:bg-slate-50 transition-colors">
                        <t.icon className="w-4 h-4 text-slate-400 mt-0.5 group-hover:text-blue-600 transition-colors shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors">{t.title}</div>
                          <div className="text-[10px] text-slate-400 truncate mt-0.5">{t.desc}</div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>

                {/* Column 2: Convert To PDF */}
                <div>
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-3 px-2 border-l-2 border-blue-500">Convert To PDF</div>
                  <div className="flex flex-col gap-1">
                    {convertToTools.map((t) => (
                      <Link key={t.href} href={t.href} className="group flex items-start gap-3 p-2 rounded-xl hover:bg-slate-50 transition-colors">
                        <t.icon className="w-4 h-4 text-slate-400 mt-0.5 group-hover:text-blue-600 transition-colors shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors">{t.title}</div>
                          <div className="text-[10px] text-slate-400 truncate mt-0.5">{t.desc}</div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>

                {/* Column 3: Convert From PDF */}
                <div>
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-3 px-2 border-l-2 border-blue-500">Convert From PDF</div>
                  <div className="flex flex-col gap-1">
                    {convertFromTools.map((t) => (
                      <Link key={t.href} href={t.href} className="group flex items-start gap-3 p-2 rounded-xl hover:bg-slate-50 transition-colors">
                        <t.icon className="w-4 h-4 text-slate-400 mt-0.5 group-hover:text-blue-600 transition-colors shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors">{t.title}</div>
                          <div className="text-[10px] text-slate-400 truncate mt-0.5">{t.desc}</div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>

                {/* Column 4: Edit & Security */}
                <div>
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-3 px-2 border-l-2 border-blue-500">Edit & Security</div>
                  <div className="flex flex-col gap-1">
                    {editTools.map((t) => (
                      <Link key={t.href} href={t.href} className="group flex items-start gap-3 p-2 rounded-xl hover:bg-slate-50 transition-colors">
                        <t.icon className="w-4 h-4 text-slate-400 mt-0.5 group-hover:text-blue-600 transition-colors shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors">{t.title}</div>
                          <div className="text-[10px] text-slate-400 truncate mt-0.5">{t.desc}</div>
                        </div>
                      </Link>
                    ))}
                    <div className="h-px bg-slate-100 my-1"></div>
                    {securityTools.map((t) => (
                      <Link key={t.href} href={t.href} className="group flex items-start gap-3 p-2 rounded-xl hover:bg-slate-50 transition-colors">
                        <t.icon className="w-4 h-4 text-slate-400 mt-0.5 group-hover:text-blue-600 transition-colors shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors">{t.title}</div>
                          <div className="text-[10px] text-slate-400 truncate mt-0.5">{t.desc}</div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Convert PDF Dropdown Trigger */}
          <div className="relative">
            <button
              onClick={() => toggleDropdown('convert')}
              onMouseEnter={() => setActiveDropdown('convert')}
              className={`flex items-center gap-1 px-4 py-2 text-sm font-semibold rounded-full transition-all focus:outline-none ${
                activeDropdown === 'convert' ? 'bg-slate-100 text-blue-600' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              Convert PDF
              <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${activeDropdown === 'convert' ? 'rotate-180' : ''}`} />
            </button>

            {/* Convert Dropdown Panel */}
            {activeDropdown === 'convert' && (
              <div 
                className="absolute left-1/2 -translate-x-1/2 top-[calc(100%+8px)] w-[520px] bg-white border border-slate-200 rounded-2xl p-6 shadow-[0_20px_50px_rgba(0,0,0,0.08)] grid grid-cols-2 gap-x-8 gap-y-4 transition-all duration-200"
                onMouseLeave={() => setActiveDropdown(null)}
              >
                {/* Column 1: Convert To PDF */}
                <div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 px-2 border-l-2 border-blue-500">Convert TO PDF</div>
                  <div className="flex flex-col gap-1">
                    {convertToTools.slice(0, 4).map((t) => (
                      <Link key={t.href} href={t.href} className="group flex items-start gap-3 p-2.5 rounded-xl hover:bg-slate-50 transition-colors">
                        <t.icon className="w-4 h-4 text-slate-400 mt-0.5 group-hover:text-blue-600 transition-colors shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors">{t.title}</div>
                          <div className="text-[10px] text-slate-400 truncate mt-0.5">{t.desc}</div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>

                {/* Column 2: Convert From PDF */}
                <div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 px-2 border-l-2 border-blue-500">Convert FROM PDF</div>
                  <div className="flex flex-col gap-1">
                    {convertFromTools.slice(0, 4).map((t) => (
                      <Link key={t.href} href={t.href} className="group flex items-start gap-3 p-2.5 rounded-xl hover:bg-slate-50 transition-colors">
                        <t.icon className="w-4 h-4 text-slate-400 mt-0.5 group-hover:text-blue-600 transition-colors shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors">{t.title}</div>
                          <div className="text-[10px] text-slate-400 truncate mt-0.5">{t.desc}</div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Image Tools Dropdown Trigger */}
          <div className="relative">
            <button
              onClick={() => toggleDropdown('image')}
              onMouseEnter={() => setActiveDropdown('image')}
              className={`flex items-center gap-1 px-4 py-2 text-sm font-semibold rounded-full transition-all focus:outline-none ${
                activeDropdown === 'image' ? 'bg-slate-100 text-blue-600' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              Image Tools
              <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${activeDropdown === 'image' ? 'rotate-180' : ''}`} />
            </button>

            {/* Image Dropdown Panel */}
            {activeDropdown === 'image' && (
              <div 
                className="absolute left-0 top-[calc(100%+8px)] w-[260px] bg-white border border-slate-200 rounded-2xl p-4 shadow-[0_20px_50px_rgba(0,0,0,0.08)] flex flex-col gap-1 transition-all duration-200"
                onMouseLeave={() => setActiveDropdown(null)}
              >
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 px-2 border-l-2 border-blue-500">Image Manipulation</div>
                {imageTools.map((t) => (
                  <Link key={t.href} href={t.href} className="group flex items-start gap-3 p-2.5 rounded-xl hover:bg-slate-50 transition-colors">
                    <t.icon className="w-4 h-4 text-slate-400 mt-0.5 group-hover:text-blue-600 transition-colors shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors">{t.title}</div>
                      <div className="text-[10px] text-slate-400 truncate mt-0.5">{t.desc}</div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

        </nav>

        {/* Mobile: Hamburger Button */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="lg:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-xl transition-colors focus:outline-none"
          aria-label="Toggle menu"
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Menu Panel */}
      {mobileMenuOpen && (
        <div className="lg:hidden absolute top-[100%] left-0 w-full bg-white border-b border-slate-200 shadow-xl overflow-y-auto max-h-[85vh] transition-all duration-300">
          <div className="px-4 py-6 flex flex-col gap-4">
            
            {/* Mobile: PDF Accordion */}
            <div className="border border-slate-100 rounded-2xl overflow-hidden">
              <button
                onClick={() => toggleMobileAccordion('pdf')}
                className="w-full flex items-center justify-between px-5 py-4 bg-slate-50/50 hover:bg-slate-50 text-slate-800 font-bold text-sm transition-colors focus:outline-none"
              >
                All
                <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${mobileAccordion === 'pdf' ? 'rotate-180' : ''}`} />
              </button>

              {mobileAccordion === 'pdf' && (
                <div className="p-4 bg-white border-t border-slate-100 flex flex-col gap-6">
                  {/* Category: Organize & Optimize */}
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 px-2 border-l-2 border-blue-500">Organize & Optimize</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {[...organizeTools, ...optimizeTools].map((t) => (
                        <Link key={t.href} href={t.href} className="flex items-center gap-3 p-2 hover:bg-slate-50 rounded-xl">
                          <t.icon className="w-4 h-4 text-blue-500 shrink-0" />
                          <span className="text-xs font-semibold text-slate-700">{t.title}</span>
                        </Link>
                      ))}
                    </div>
                  </div>

                  {/* Category: Convert To PDF */}
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 px-2 border-l-2 border-blue-500">Convert To PDF</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {convertToTools.map((t) => (
                        <Link key={t.href} href={t.href} className="flex items-center gap-3 p-2 hover:bg-slate-50 rounded-xl">
                          <t.icon className="w-4 h-4 text-blue-500 shrink-0" />
                          <span className="text-xs font-semibold text-slate-700">{t.title}</span>
                        </Link>
                      ))}
                    </div>
                  </div>

                  {/* Category: Convert From PDF */}
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 px-2 border-l-2 border-blue-500">Convert From PDF</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {convertFromTools.map((t) => (
                        <Link key={t.href} href={t.href} className="flex items-center gap-3 p-2 hover:bg-slate-50 rounded-xl">
                          <t.icon className="w-4 h-4 text-blue-500 shrink-0" />
                          <span className="text-xs font-semibold text-slate-700">{t.title}</span>
                        </Link>
                      ))}
                    </div>
                  </div>

                  {/* Category: Edit & Security */}
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 px-2 border-l-2 border-blue-500">Edit & Security</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {[...editTools, ...securityTools].map((t) => (
                        <Link key={t.href} href={t.href} className="flex items-center gap-3 p-2 hover:bg-slate-50 rounded-xl">
                          <t.icon className="w-4 h-4 text-blue-500 shrink-0" />
                          <span className="text-xs font-semibold text-slate-700">{t.title}</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Mobile: Convert PDF Accordion */}
            <div className="border border-slate-100 rounded-2xl overflow-hidden">
              <button
                onClick={() => toggleMobileAccordion('convert')}
                className="w-full flex items-center justify-between px-5 py-4 bg-slate-50/50 hover:bg-slate-50 text-slate-800 font-bold text-sm transition-colors focus:outline-none"
              >
                Convert PDF
                <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${mobileAccordion === 'convert' ? 'rotate-180' : ''}`} />
              </button>

              {mobileAccordion === 'convert' && (
                <div className="p-4 bg-white border-t border-slate-100 flex flex-col gap-6">
                  {/* Category: Convert To PDF */}
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 px-2 border-l-2 border-blue-500">Convert TO PDF</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {convertToTools.slice(0, 4).map((t) => (
                        <Link key={t.href} href={t.href} className="flex items-center gap-3 p-2 hover:bg-slate-50 rounded-xl">
                          <t.icon className="w-4 h-4 text-blue-500 shrink-0" />
                          <span className="text-xs font-semibold text-slate-700">{t.title}</span>
                        </Link>
                      ))}
                    </div>
                  </div>

                  {/* Category: Convert From PDF */}
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 px-2 border-l-2 border-blue-500">Convert FROM PDF</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {convertFromTools.slice(0, 4).map((t) => (
                        <Link key={t.href} href={t.href} className="flex items-center gap-3 p-2 hover:bg-slate-50 rounded-xl">
                          <t.icon className="w-4 h-4 text-blue-500 shrink-0" />
                          <span className="text-xs font-semibold text-slate-700">{t.title}</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Mobile: Image Accordion */}
            <div className="border border-slate-100 rounded-2xl overflow-hidden">
              <button
                onClick={() => toggleMobileAccordion('image')}
                className="w-full flex items-center justify-between px-5 py-4 bg-slate-50/50 hover:bg-slate-50 text-slate-800 font-bold text-sm transition-colors focus:outline-none"
              >
                Image Tools
                <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${mobileAccordion === 'image' ? 'rotate-180' : ''}`} />
              </button>

              {mobileAccordion === 'image' && (
                <div className="p-4 bg-white border-t border-slate-100 flex flex-col gap-2">
                  {imageTools.map((t) => (
                    <Link key={t.href} href={t.href} className="flex items-center gap-3 p-2.5 hover:bg-slate-50 rounded-xl">
                      <t.icon className="w-4 h-4 text-blue-500 shrink-0" />
                      <span className="text-xs font-semibold text-slate-700">{t.title}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

          </div>
        </div>
      )}
    </header>
  );
}
