"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { Loader2, ShieldCheck, Zap, ArrowLeft, Globe, Link as LinkIcon } from 'lucide-react';

export default function HtmlToPdfPage() {
  const [url, setUrl] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const handleConvert = async () => {
    if (!url.trim()) {
      alert('Please enter a website URL.');
      return;
    }

    setIsProcessing(true);
    
    try {
      const formData = new FormData();
      formData.append('url', url);

      const response = await fetch('/api/pdf/html-to-pdf', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to convert website to PDF. Ensure the URL is accessible.');
      }

      // Handle file download
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = 'najhipro_webpage.pdf';
      // document.body.appendChild(a);
      window.dispatchEvent(new CustomEvent('showDownloadReady', { detail: { url: a.href, filename: a.download } }));
      // URL revocation handled by modal
      // a.remove();
      
    } catch (error: any) {
      console.error(error);
      alert(error.message || 'An error occurred while converting the webpage. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex-grow flex flex-col items-center bg-[#fdfdfc] min-h-screen">
      
      {/* Header */}
      

      {/* Main Tool Area */}
      <main className="w-full flex flex-col items-center flex-grow pt-16 pb-24 px-4 md:px-8">
        
        <h1 className="text-3xl md:text-5xl font-bold text-slate-900 mb-4 tracking-tight text-center">HTML to PDF</h1>
        <p className="text-lg text-slate-500 mb-12 text-center max-w-xl">
          Convert any public webpage to a high-quality PDF document instantly.
        </p>

        <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-3xl p-8 md:p-12 shadow-xl shadow-slate-200/50 flex flex-col items-center relative mb-8">
          
          <Globe className="w-16 h-16 text-blue-500 mb-6" />
          
          <div className="w-full mb-8">
            <label className="block text-sm font-semibold text-slate-700 mb-3 text-left">Website URL</label>
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <LinkIcon className="h-5 w-5 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
              </div>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com"
                className="w-full pl-12 pr-4 py-4 rounded-2xl border-2 border-slate-200 focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-medium text-slate-900 text-lg placeholder:text-slate-400"
              />
            </div>
          </div>

          <button 
            onClick={handleConvert}
            disabled={isProcessing || !url.trim()}
            className={`flex items-center justify-center gap-3 w-full text-lg md:text-xl font-bold py-5 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] transition-all duration-300 ${
              isProcessing || !url.trim()
                ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                : 'bg-slate-900 hover:bg-slate-800 text-white hover:shadow-[0_12px_40px_rgb(0,0,0,0.16)] hover:-translate-y-1'
            }`}
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-6 h-6 animate-spin" />
                Capturing Webpage...
              </>
            ) : (
              <>
                <Globe className="w-6 h-6" />
                Convert Webpage
              </>
            )}
          </button>
        </div>
      </main>

      {/* SEO Section */}
      <section className="w-full bg-white border-t border-slate-100 py-16 md:py-24 mt-auto">
        <div className="max-w-4xl mx-auto px-4 md:px-8 text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mb-6 tracking-tight">Convert HTML to PDF Perfectly</h2>
          <p className="text-base md:text-lg text-slate-600 mb-10 leading-relaxed">
            Capture exact visual replicas of websites and save them as PDF documents. Our high-performance headless rendering engine faithfully processes CSS, JavaScript, and fonts before generating your flawless document entirely on our remote servers.
          </p>
          
          <div className="grid sm:grid-cols-2 gap-8 text-left max-w-2xl mx-auto">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 flex-shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-semibold text-slate-900 mb-1">Absolute Privacy</h4>
                <p className="text-sm text-slate-500">Your generated documents are streamed directly to you and instantly wiped from our memory.</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 flex-shrink-0">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-semibold text-slate-900 mb-1">True Rendering</h4>
                <p className="text-sm text-slate-500">We utilize enterprise Chromium engines to ensure your PDF looks exactly like the live website.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
