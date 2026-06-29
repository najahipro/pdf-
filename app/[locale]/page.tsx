"use client";

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { 
  Search, FileOutput, FileImage, FileText, Minimize2, Minimize,
  Scissors, Presentation, Table, Edit3, Type, Image as ImageIcon,
  ListOrdered, Droplet, RotateCw, Globe, Unlock, Lock,
  LayoutGrid, Wrench, ShieldCheck, ChevronDown, Maximize, RefreshCw,
  PenTool, Crop, Archive, Camera, GitCompare, EyeOff
} from 'lucide-react';

import SEO from '@/components/SEO';
import InfiniteMarquee from '@/components/InfiniteMarquee';

export default function HomePage() {
  const t = useTranslations('Index');
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const getT = (key: string, fallback: string) => {
    try {
      const val = t(key);
      return val.includes('Index.') ? fallback : val;
    } catch {
      return fallback;
    }
  };

  const tools = [
    { id: 'mergePdf', category: 'Organize PDF', title: getT('tools.mergePdf', 'Merge PDF'), description: getT('tools.mergePdfDesc', 'Combine multiple PDFs into one unified document.'), icon: <FileOutput className="w-8 h-8 md:w-10 md:h-10 text-slate-400 group-hover:text-blue-600 transition-colors" /> },
    { id: 'splitPdf', category: 'Organize PDF', title: getT('tools.splitPdf', 'Split PDF'), description: getT('tools.splitPdfDesc', 'Separate one page or a whole set for easy conversion into independent PDF files.'), icon: <Scissors className="w-8 h-8 md:w-10 md:h-10 text-slate-400 group-hover:text-blue-600 transition-colors" /> },
    { id: 'compressPdf', category: 'Optimize PDF', title: getT('tools.compressPdf', 'Compress PDF'), description: getT('tools.compressPdfDesc', 'Reduce the file size of your PDF while maintaining quality.'), icon: <Minimize2 className="w-8 h-8 md:w-10 md:h-10 text-slate-400 group-hover:text-blue-600 transition-colors" /> },
    { id: 'pdfToWord', category: 'Convert PDF', title: getT('tools.pdfToWord', 'PDF to Word'), description: getT('tools.pdfToWordDesc', 'Easily convert your PDF files into easy to edit DOC and DOCX documents.'), icon: <FileText className="w-8 h-8 md:w-10 md:h-10 text-slate-400 group-hover:text-blue-600 transition-colors" /> },
    { id: 'pdfToPowerpoint', category: 'Convert PDF', title: getT('tools.pdfToPowerpoint', 'PDF to PowerPoint'), description: getT('tools.pdfToPowerpointDesc', 'Turn your PDF files into easy to edit PPT and PPTX slideshows.'), icon: <Presentation className="w-8 h-8 md:w-10 md:h-10 text-slate-400 group-hover:text-blue-600 transition-colors" /> },
    { id: 'pdfToExcel', category: 'Convert PDF', title: getT('tools.pdfToExcel', 'PDF to Excel'), description: getT('tools.pdfToExcelDesc', 'Pull data straight from PDFs into Excel spreadsheets in a few short seconds.'), icon: <Table className="w-8 h-8 md:w-10 md:h-10 text-slate-400 group-hover:text-blue-600 transition-colors" /> },
    { id: 'wordToPdf', category: 'Convert PDF', title: getT('tools.wordToPdf', 'Word to PDF'), description: getT('tools.wordToPdfDesc', 'Make DOC and DOCX files easy to read by converting them to PDF.'), icon: <Type className="w-8 h-8 md:w-10 md:h-10 text-slate-400 group-hover:text-blue-600 transition-colors" /> },
    { id: 'powerpointToPdf', category: 'Convert PDF', title: getT('tools.powerpointToPdf', 'PowerPoint to PDF'), description: getT('tools.powerpointToPdfDesc', 'Make PPT and PPTX slideshows easy to view by converting them to PDF.'), icon: <Presentation className="w-8 h-8 md:w-10 md:h-10 text-slate-400 group-hover:text-blue-600 transition-colors" /> },
    { id: 'excelToPdf', category: 'Convert PDF', title: getT('tools.excelToPdf', 'Excel to PDF'), description: getT('tools.excelToPdfDesc', 'Make EXCEL spreadsheets easy to read by converting them to PDF.'), icon: <Table className="w-8 h-8 md:w-10 md:h-10 text-slate-400 group-hover:text-blue-600 transition-colors" /> },
    { id: 'editPdf', category: 'Organize PDF', title: getT('tools.editPdf', 'Edit PDF'), description: getT('tools.editPdfDesc', 'Add text, images, shapes or freehand annotations to a PDF document.'), icon: <Edit3 className="w-8 h-8 md:w-10 md:h-10 text-slate-400 group-hover:text-blue-600 transition-colors" /> },
    { id: 'pdfToJpg', category: 'Convert PDF', title: getT('tools.pdfToJpg', 'PDF to JPG'), description: getT('tools.pdfToJpgDesc', 'Convert each PDF page into a JPG or extract all images contained in a PDF.'), icon: <ImageIcon className="w-8 h-8 md:w-10 md:h-10 text-slate-400 group-hover:text-blue-600 transition-colors" /> },
    { id: 'jpgToPdf', category: 'Convert PDF', title: getT('tools.jpgToPdf', 'JPG to PDF'), description: getT('tools.jpgToPdfDesc', 'Convert JPG images to PDF in seconds. Easily adjust orientation and margins.'), icon: <FileImage className="w-8 h-8 md:w-10 md:h-10 text-slate-400 group-hover:text-blue-600 transition-colors" /> },
    { id: 'pageNumbers', category: 'Organize PDF', title: getT('tools.pageNumbers', 'Page Numbers'), description: getT('tools.pageNumbersDesc', 'Add page numbers into PDFs with ease. Choose your positions, dimensions, typography.'), icon: <ListOrdered className="w-8 h-8 md:w-10 md:h-10 text-slate-400 group-hover:text-blue-600 transition-colors" /> },
    { id: 'addWatermark', category: 'PDF Security', title: getT('tools.addWatermark', 'Add Watermark'), description: getT('tools.addWatermarkDesc', 'Stamp an image or text over your PDF in seconds. Choose the typography, transparency and position.'), icon: <Droplet className="w-8 h-8 md:w-10 md:h-10 text-slate-400 group-hover:text-blue-600 transition-colors" /> },
    { id: 'rotatePdf', category: 'Organize PDF', title: getT('tools.rotatePdf', 'Rotate PDF'), description: getT('tools.rotatePdfDesc', 'Rotate your PDFs the way you need them. You can even rotate multiple PDFs at once!'), icon: <RotateCw className="w-8 h-8 md:w-10 md:h-10 text-slate-400 group-hover:text-blue-600 transition-colors" /> },
    { id: 'htmlToPdf', category: 'Convert PDF', title: getT('tools.htmlToPdf', 'HTML to PDF'), description: getT('tools.htmlToPdfDesc', 'Convert webpages in HTML to PDF. Copy and paste the URL of the page you want and convert it to PDF.'), icon: <Globe className="w-8 h-8 md:w-10 md:h-10 text-slate-400 group-hover:text-blue-600 transition-colors" /> },
    { id: 'unlockPdf', category: 'PDF Security', title: getT('tools.unlockPdf', 'Unlock PDF'), description: getT('tools.unlockPdfDesc', 'Remove PDF password security, giving you the freedom to use your PDFs as you want.'), icon: <Unlock className="w-8 h-8 md:w-10 md:h-10 text-slate-400 group-hover:text-blue-600 transition-colors" /> },
    { id: 'protectPdf', category: 'PDF Security', title: getT('tools.protectPdf', 'Protect PDF'), description: getT('tools.protectPdfDesc', 'Encrypt your PDF with a password to keep sensitive data confidential.'), icon: <Lock className="w-8 h-8 md:w-10 md:h-10 text-slate-400 group-hover:text-blue-600 transition-colors" /> },
    { id: 'organizePdf', category: 'Organize PDF', title: getT('tools.organizePdf', 'Organize PDF'), description: getT('tools.organizePdfDesc', 'Sort pages of your PDF file however you like. Delete PDF pages or add PDF pages to your document at your convenience.'), icon: <LayoutGrid className="w-8 h-8 md:w-10 md:h-10 text-slate-400 group-hover:text-blue-600 transition-colors" /> },
    { id: 'repairPdf', category: 'Optimize PDF', title: getT('tools.repairPdf', 'Repair PDF'), description: getT('tools.repairPdfDesc', 'Repair a damaged PDF and recover data from corrupt PDF. Fix PDF files with our Repair tool.'), icon: <Wrench className="w-8 h-8 md:w-10 md:h-10 text-slate-400 group-hover:text-blue-600 transition-colors" /> },
    { id: 'compressImage', category: 'Image Tools', title: 'Compress Image', description: 'Reduce the file size of your images.', icon: <Minimize className="w-8 h-8 md:w-10 md:h-10 text-slate-400 group-hover:text-blue-600 transition-colors" /> },
    { id: 'convertImage', category: 'Image Tools', title: 'Convert Image', description: 'Change image formats seamlessly.', icon: <RefreshCw className="w-8 h-8 md:w-10 md:h-10 text-slate-400 group-hover:text-blue-600 transition-colors" /> },
    { id: 'resizeImage', category: 'Image Tools', title: 'Resize Image', description: 'Change the dimensions of your photos.', icon: <Maximize className="w-8 h-8 md:w-10 md:h-10 text-slate-400 group-hover:text-blue-600 transition-colors" /> },
    
    // 6 new tools added to dashboard
    { id: 'signPdf', category: 'PDF Security', title: getT('tools.signPdf', 'Sign PDF'), description: getT('tools.signPdfDesc', 'Sign yourself or request electronic signatures.'), icon: <PenTool className="w-8 h-8 md:w-10 md:h-10 text-slate-400 group-hover:text-blue-600 transition-colors" /> },
    { id: 'cropPdf', category: 'Organize PDF', title: getT('tools.cropPdf', 'Crop PDF'), description: getT('tools.cropPdfDesc', 'Crop margins of PDF documents.'), icon: <Crop className="w-8 h-8 md:w-10 md:h-10 text-slate-400 group-hover:text-blue-600 transition-colors" /> },
    { id: 'pdfToPdfa', category: 'Convert PDF', title: getT('tools.pdfToPdfa', 'PDF to PDF/A'), description: getT('tools.pdfToPdfaDesc', 'Transform your PDF to PDF/A for archiving.'), icon: <Archive className="w-8 h-8 md:w-10 md:h-10 text-slate-400 group-hover:text-blue-600 transition-colors" /> },
    { id: 'scanToPdf', category: 'Convert PDF', title: getT('tools.scanToPdf', 'Scan to PDF'), description: getT('tools.scanToPdfDesc', 'Capture document scans and send them to browser.'), icon: <Camera className="w-8 h-8 md:w-10 md:h-10 text-slate-400 group-hover:text-blue-600 transition-colors" /> },
    { id: 'comparePdf', category: 'Organize PDF', title: getT('tools.comparePdf', 'Compare PDF'), description: getT('tools.comparePdfDesc', 'Show a side-by-side document comparison.'), icon: <GitCompare className="w-8 h-8 md:w-10 md:h-10 text-slate-400 group-hover:text-blue-600 transition-colors" /> },
    { id: 'redactPdf', category: 'PDF Security', title: getT('tools.redactPdf', 'Redact PDF'), description: getT('tools.redactPdfDesc', 'Redact text and graphics to remove sensitive information.'), icon: <EyeOff className="w-8 h-8 md:w-10 md:h-10 text-slate-400 group-hover:text-blue-600 transition-colors" /> }
  ];

  const categories = ['All', 'Organize PDF', 'Optimize PDF', 'Convert PDF', 'PDF Security', 'Image Tools'];

  // Filter logic
  const filteredTools = tools.filter(tool => {
    const matchesCategory = activeCategory === 'All' || tool.category === activeCategory;
    const matchesSearch = tool.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          tool.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="flex-grow flex flex-col items-center bg-[#fdfdfc]">
      <SEO 
        title="najhi pro - 100% Free & Secure PDF and Image Tools" 
        description="Convert, merge, split, compress, protect, unlock, and repair your PDF and image files quickly and easily in your browser. 100% secure and private."
        canonical=""
        keywords="pdf converter, merge pdf, split pdf, compress pdf, convert pdf to word, lock pdf, unlock pdf, repair corrupted pdf, image tools"
      />
      
      

      {/* Refined Hero Section */}
      <main className="w-full flex flex-col items-center text-center">
        <section className="w-full max-w-5xl px-4 md:px-8 pt-16 md:pt-24 pb-10 md:pb-16 flex flex-col items-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 text-blue-700 text-xs md:text-sm font-medium mb-8">
            <ShieldCheck className="w-4 h-4 md:w-5 md:h-5" />
            100% Secure & Free PDF Tools
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold text-slate-900 mb-6 tracking-tight leading-tight px-2">
            Every tool you need to <br className="hidden md:block"/> work with PDFs, in one place.
          </h1>
          <p className="text-base sm:text-lg md:text-xl text-slate-500 mb-10 md:mb-12 max-w-2xl font-light px-4">
            Convert, merge, and compress your files quickly and easily. No installation required. Fully secure and private.
          </p>
          
          <div className="relative w-full max-w-xl group px-4 md:px-0">
            <div className="absolute inset-y-0 left-8 md:left-5 flex items-center pointer-events-none">
              <Search className="h-5 w-5 md:h-6 md:w-6 text-slate-400 group-focus-within:text-blue-600 transition-colors" />
            </div>
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for a tool..."
              className="w-full pl-12 md:pl-14 pr-6 py-4 md:py-5 rounded-2xl bg-white border border-slate-200 shadow-[0_8px_30px_rgb(0,0,0,0.04)] focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 text-base md:text-lg transition-all"
            />
          </div>
        </section>


        {/* Category Filter Bar */}
        <div className="w-full max-w-7xl px-4 md:px-8 mb-8 mt-12 md:mt-16">
          <div className="flex overflow-x-auto hide-scrollbar space-x-2 md:space-x-4 border-b border-slate-200 pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`whitespace-nowrap px-4 py-2 text-sm md:text-base font-semibold transition-all border-b-2 ${
                  activeCategory === cat
                    ? 'text-blue-600 border-blue-600'
                    : 'text-slate-500 border-transparent hover:text-slate-800 hover:border-slate-300'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Tools Grid */}
        <section className="w-[95%] max-w-[1800px] mx-auto pb-16 md:pb-20">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 xl:gap-6">
            {filteredTools.map((tool) => (
              <Link 
                href={
                  tool.id === 'mergePdf' ? '/merge-pdf' : 
                  tool.id === 'splitPdf' ? '/split-pdf' : 
                  tool.id === 'jpgToPdf' ? '/jpg-to-pdf' : 
                  tool.id === 'pdfToJpg' ? '/pdf-to-jpg' : 
                  tool.id === 'rotatePdf' ? '/rotate-pdf' : 
                  tool.id === 'protectPdf' ? '/protect-pdf' : 
                  tool.id === 'unlockPdf' ? '/unlock-pdf' : 
                  tool.id === 'addWatermark' ? '/add-watermark' : 
                  tool.id === 'pageNumbers' ? '/page-numbers' : 
                  tool.id === 'organizePdf' ? '/organize-pdf' : 
                  tool.id === 'htmlToPdf' ? '/html-to-pdf' : 
                  tool.id === 'pdfToWord' ? '/pdf-to-word' : 
                  tool.id === 'wordToPdf' ? '/word-to-pdf' : 
                  tool.id === 'powerpointToPdf' ? '/powerpoint-to-pdf' : 
                  tool.id === 'excelToPdf' ? '/excel-to-pdf' : 
                  tool.id === 'pdfToPowerpoint' ? '/pdf-to-powerpoint' : 
                  tool.id === 'pdfToExcel' ? '/pdf-to-excel' : 
                  tool.id === 'editPdf' ? '/edit-pdf' : 
                  tool.id === 'compressImage' ? '/compress-image' : 
                  tool.id === 'convertImage' ? '/convert-image' : 
                  tool.id === 'resizeImage' ? '/resize-image' : 
                  tool.id === 'signPdf' ? '/sign-pdf' : 
                  tool.id === 'cropPdf' ? '/crop-pdf' : 
                  tool.id === 'pdfToPdfa' ? '/pdf-to-pdf-a' : 
                  tool.id === 'scanToPdf' ? '/scan-to-pdf' : 
                  tool.id === 'comparePdf' ? '/compare-pdf' : 
                  tool.id === 'redactPdf' ? '/redact-pdf' : 
                  tool.id === 'repairPdf' ? '/repair-pdf' :
                  '/coming-soon'
                } 
                key={tool.id} 
                className="group bg-white rounded-2xl p-6 border border-slate-200 shadow-[0_2px_10px_rgb(0,0,0,0.01)] hover:shadow-lg hover:border-blue-200 hover:-translate-y-1 transition-all duration-300 cursor-pointer flex flex-col items-center justify-center text-center w-full min-h-[220px]"
              >
                <div className="flex-shrink-0 mb-4 p-3 rounded-xl bg-slate-50 group-hover:bg-blue-50 transition-colors">
                  {tool.icon}
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 mb-1.5 tracking-tight group-hover:text-blue-600 transition-colors">{tool.title}</h3>
                  <p className="text-xs text-slate-500 leading-relaxed font-medium line-clamp-2">{tool.description}</p>
                </div>
              </Link>
            ))}
          </div>
          {filteredTools.length === 0 && (
             <div className="text-center py-12 text-slate-500">No tools found matching your criteria.</div>
          )}
        </section>

        {/* Why Choose Us Section (Full-Width Zig-Zag Layout) */}
        <section className="w-full max-w-7xl mx-auto px-4 md:px-8 py-16 md:py-28 relative">
          
          {/* Centered Header */}
          <div className="text-center max-w-3xl mx-auto mb-20 md:mb-28">
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-slate-900 tracking-tight leading-tight">
              Why choose najhi pro?
            </h2>
            <p className="mt-6 text-lg text-slate-500 font-medium">
              The premium B2B utility platform built for modern professionals. Everything you need, precisely where you need it.
            </p>
          </div>

          {/* Full-Width Zig-Zag Features */}
          <div className="flex flex-col gap-24 lg:gap-32">
            
            {/* Feature 1: Image Left, Text Right */}
            <div className="flex flex-col md:flex-row items-center gap-10 lg:gap-16">
              <div className="w-full md:w-1/2">
                <div className="w-full aspect-[4/3] rounded-3xl overflow-hidden shadow-[0_8px_30px_rgb(0,0,0,0.06)] border border-slate-200/50 hover:shadow-lg transition-all duration-500 hover:-translate-y-1">
                  <img src="/Blazing Fast Processing.jpg" alt="Blazing Fast Processing" className="w-full h-full object-cover" />
                </div>
              </div>
              <div className="w-full md:w-1/2 flex flex-col justify-center lg:pl-8">
                <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-6 font-bold text-xl">1</div>
                <h3 className="text-3xl font-bold text-slate-900 mb-5 tracking-tight">Blazing Fast Processing</h3>
                <p className="text-slate-600 leading-relaxed text-lg">
                  Built on high-performance cloud architecture. Process, convert, and compress heavy documents in milliseconds without draining your local device's resources.
                </p>
              </div>
            </div>

            {/* Feature 2: Text Left, Image Right */}
            <div className="flex flex-col md:flex-row-reverse items-center gap-10 lg:gap-16">
              <div className="w-full md:w-1/2">
                <div className="w-full aspect-[4/3] rounded-3xl overflow-hidden shadow-[0_8px_30px_rgb(0,0,0,0.06)] border border-slate-200/50 hover:shadow-lg transition-all duration-500 hover:-translate-y-1">
                  <img src="/Enterprise-Grade Privacy.jpg" alt="Enterprise-Grade Privacy" className="w-full h-full object-cover" />
                </div>
              </div>
              <div className="w-full md:w-1/2 flex flex-col justify-center lg:pr-8">
                <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-6 font-bold text-xl">2</div>
                <h3 className="text-3xl font-bold text-slate-900 mb-5 tracking-tight">Enterprise-Grade Privacy</h3>
                <p className="text-slate-600 leading-relaxed text-lg">
                  Your data belongs to you. We employ a strict zero-logging policy where files are processed in secure memory and instantly purged from our servers.
                </p>
              </div>
            </div>

            {/* Feature 3: Image Left, Text Right */}
            <div className="flex flex-col md:flex-row items-center gap-10 lg:gap-16">
              <div className="w-full md:w-1/2">
                <div className="w-full aspect-[4/3] rounded-3xl overflow-hidden shadow-[0_8px_30px_rgb(0,0,0,0.06)] border border-slate-200/50 hover:shadow-lg transition-all duration-500 hover:-translate-y-1">
                  <img src="/Seamless Compatibility.jpg" alt="Seamless Compatibility" className="w-full h-full object-cover" />
                </div>
              </div>
              <div className="w-full md:w-1/2 flex flex-col justify-center lg:pl-8">
                <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-6 font-bold text-xl">3</div>
                <h3 className="text-3xl font-bold text-slate-900 mb-5 tracking-tight">Seamless Compatibility</h3>
                <p className="text-slate-600 leading-relaxed text-lg">
                  Designed for modern workflows. Access your utility dashboard effortlessly across Windows, macOS, iOS, and Android without installing any software.
                </p>
              </div>
            </div>

          </div>
        </section>

        {/* Compact FAQ Section */}
        <section className="w-full bg-white border-t border-slate-100 py-16">
          <div className="max-w-3xl mx-auto px-4 md:px-8">
            <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mb-8 text-center tracking-tight">Frequently Asked Questions</h2>
            <div className="space-y-3 text-left">
              
              <details className="group border border-slate-200 rounded-2xl bg-white overflow-hidden [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer items-center justify-between gap-1.5 p-5 md:p-6 text-slate-900 font-semibold bg-slate-50/50 hover:bg-slate-50 transition-colors">
                  <span className="text-base md:text-lg pr-4">Are my files completely safe and private?</span>
                  <ChevronDown className="w-5 h-5 transition duration-300 group-open:-rotate-180 text-slate-400 flex-shrink-0" />
                </summary>
                <div className="p-5 md:p-6 pt-0 md:pt-0 text-sm md:text-base text-slate-600 leading-relaxed border-t border-slate-100 mt-4">
                  Absolutely. Your files are protected by 256-bit TLS encryption during transfer. Our stateless processing means your documents are manipulated entirely in our server's RAM. They are never saved to disk and are automatically, permanently deleted immediately after processing. We cannot read, share, or access your content.
                </div>
              </details>

              <details className="group border border-slate-200 rounded-2xl bg-white overflow-hidden [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer items-center justify-between gap-1.5 p-5 md:p-6 text-slate-900 font-semibold bg-slate-50/50 hover:bg-slate-50 transition-colors">
                  <span className="text-base md:text-lg pr-4">Is there a maximum file size limit?</span>
                  <ChevronDown className="w-5 h-5 transition duration-300 group-open:-rotate-180 text-slate-400 flex-shrink-0" />
                </summary>
                <div className="p-5 md:p-6 pt-0 md:pt-0 text-sm md:text-base text-slate-600 leading-relaxed border-t border-slate-100 mt-4">
                  Currently, we support extremely generous limits to accommodate heavy business use: up to 50MB per PDF document and up to 20MB per image file. This successfully covers over 99% of all standard digital document operations.
                </div>
              </details>

              <details className="group border border-slate-200 rounded-2xl bg-white overflow-hidden [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer items-center justify-between gap-1.5 p-5 md:p-6 text-slate-900 font-semibold bg-slate-50/50 hover:bg-slate-50 transition-colors">
                  <span className="text-base md:text-lg pr-4">Do I need to install any software?</span>
                  <ChevronDown className="w-5 h-5 transition duration-300 group-open:-rotate-180 text-slate-400 flex-shrink-0" />
                </summary>
                <div className="p-5 md:p-6 pt-0 md:pt-0 text-sm md:text-base text-slate-600 leading-relaxed border-t border-slate-100 mt-4">
                  No installation is required whatsoever. najhi pro is a completely web-based application. You can merge, split, and compress PDFs directly from your browser on any modern device.
                </div>
              </details>

            </div>
          </div>
        </section>

      </main>

      {/* Infinite Marquee — Supported Formats */}
      <div className="w-full relative z-0">
        <InfiniteMarquee />
      </div>

      <style jsx global>{`
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .hide-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
}
