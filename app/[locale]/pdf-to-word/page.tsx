"use client";

import React, { useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import axios from 'axios';
import { UploadCloud, FileText, X, Loader2, ArrowLeft, FileOutput, CheckCircle2, ShieldCheck, Zap } from 'lucide-react';

import SEO from '@/components/SEO';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  // document.body.appendChild(a); window.dispatchEvent(new CustomEvent('showDownloadReady', { detail: { url: a.href, filename: a.download } }));
  // URL revocation handled by modal // a.remove();
}

export default function PdfToWordPage() {
  const [file, setFile]           = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress]   = useState(0);
  const [statusMsg, setStatusMsg] = useState('');
  const [done, setDone]           = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver  = useCallback((e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); }, []);
  const handleDragLeave = useCallback((e: React.DragEvent) => { e.preventDefault(); setIsDragging(false); }, []);
  const handleDrop      = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false);
    const f = Array.from(e.dataTransfer.files).find(f => f.type === 'application/pdf');
    if (f) { setFile(f); setDone(false); }
  }, []);
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = Array.from(e.target.files ?? []).find(f => f.type === 'application/pdf');
    if (f) { setFile(f); setDone(false); }
  };
  const removeFile = () => { setFile(null); setProgress(0); setDone(false); setStatusMsg(''); };
  const fmt = (b: number) => b < 1048576 ? `${(b / 1024).toFixed(0)} KB` : `${(b / 1048576).toFixed(2)} MB`;

  const handleConvert = async () => {
    if (!file) return;
    setIsProcessing(true); setProgress(0); setDone(false);
    setStatusMsg('Uploading to secure server…');

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await axios.post('/api/pdf/pdf-to-word', formData, {
        responseType: 'blob',
        timeout: 300_000,
        onUploadProgress: (e) => {
          if (e.total) {
            const pct = Math.round((e.loaded / e.total) * 60);
            setProgress(pct);
            if (pct >= 60) setStatusMsg('Converting with Python pdf2docx on secure server…');
          }
        },
      });

      setProgress(90); setStatusMsg('Structuring document…');
      await new Promise(r => setTimeout(r, 300));
      setProgress(100); setStatusMsg('Done!');
      setDone(true);

      triggerDownload(res.data, file.name.replace(/\.pdf$/i, '.docx'));
    } catch (err: any) {
      if (err?.response?.status === 422) {
        alert("Error converting this specific PDF structure.");
        return;
      }
      const msg = err?.response?.data
        ? await err.response.data.text().catch(() => '')
        : '';
      let parsed: any = {};
      try { parsed = JSON.parse(msg); } catch {}
      alert(parsed?.error || err.message || 'Word conversion failed. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex-grow flex flex-col items-center bg-[#fdfdfc] min-h-screen">
      <SEO 
        title="Convert PDF to Word Online - 100% Free" 
        description="Convert your PDF files to editable Microsoft Word DOCX documents online for free. Highly accurate formatting and layouts representation."
        canonical="/pdf-to-word"
        keywords="pdf to word, convert pdf to word, pdf to docx, convert pdf to docx online, editable word document"
      />
      

      <main className="w-full flex flex-col items-center flex-grow pt-12 pb-24 px-4 md:px-8">
        <h1 className="text-3xl md:text-5xl font-bold text-slate-900 mb-4 tracking-tight text-center">PDF to Word</h1>
        <p className="text-lg text-slate-500 mb-10 text-center max-w-xl">
          Convert PDF files into editable Word documents quickly and easily.
        </p>

        {!file ? (
          <div
            onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}
            className={`w-full max-w-4xl h-80 md:h-[400px] border-2 border-dashed rounded-3xl flex flex-col items-center justify-center transition-all duration-300 bg-slate-50/50 cursor-pointer ${isDragging ? 'border-blue-500 bg-blue-50/30' : 'border-slate-300 hover:border-slate-400'}`}
            onClick={() => fileInputRef.current?.click()}
          >
            <UploadCloud className={`w-20 h-20 mb-6 ${isDragging ? 'text-blue-500' : 'text-slate-300'}`} />
            <p className="text-lg font-semibold text-slate-600 mb-2">Drop your PDF here</p>
            <p className="text-sm text-slate-400">or click to browse</p>
            <input type="file" accept="application/pdf" className="hidden" ref={fileInputRef} onChange={handleFileSelect} />
          </div>
        ) : (
          <div className="w-full max-w-md flex flex-col gap-5">
            {/* File chip */}
            <div className="w-full bg-white border border-slate-200 rounded-2xl px-5 py-4 flex items-center gap-4 shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
                <FileOutput className="w-5 h-5 text-blue-500" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-slate-800 truncate text-sm">{file.name}</p>
                <p className="text-xs text-slate-400 mt-0.5">{fmt(file.size)}</p>
              </div>
              {!isProcessing && (
                <button onClick={removeFile} className="p-2 bg-red-50 text-red-400 rounded-full hover:bg-red-100 transition-colors shrink-0">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>



            {/* Progress */}
            {isProcessing && (
              <div className="w-full bg-white border border-slate-200 rounded-2xl px-5 py-4 shadow-sm">
                <div className="flex justify-between items-center mb-2">
                  <p className="text-sm font-medium text-slate-600">{statusMsg}</p>
                  <span className="text-sm font-bold text-blue-600">{progress}%</span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-blue-500 to-blue-400 rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
                </div>
              </div>
            )}

            {/* Success */}
            {done && !isProcessing && (
              <div className="w-full bg-emerald-50 border border-emerald-200 rounded-2xl px-5 py-4 flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                <p className="text-sm font-semibold text-emerald-700">Word file downloaded successfully!</p>
              </div>
            )}

            {/* Action */}
            <button
              onClick={handleConvert} disabled={isProcessing}
              className={`flex items-center justify-center gap-3 w-full text-lg font-bold py-5 rounded-2xl transition-all duration-300 ${
                isProcessing
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  : 'bg-slate-900 hover:bg-slate-800 text-white shadow-lg hover:shadow-xl hover:-translate-y-0.5'
              }`}
            >
              {isProcessing ? <><Loader2 className="w-5 h-5 animate-spin" /> Processing on secure server…</> : <><FileText className="w-5 h-5" /> Convert to Word</>}
            </button>
          </div>
        )}
      </main>

      {/* SEO Section */}
      <section className="w-full bg-white border-t border-slate-100 py-16 md:py-24 mt-auto">
        <div className="max-w-4xl mx-auto px-4 md:px-8 text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mb-6 tracking-tight">Free PDF to Word Converter</h2>
          <p className="text-base md:text-lg text-slate-600 mb-10 leading-relaxed">
            Convert your PDF documents to editable Microsoft Word files online while maintaining the original formatting, fonts, and layouts perfectly intact. Securely processed entirely in memory.
          </p>
          
          <div className="grid sm:grid-cols-2 gap-8 text-left max-w-2xl mx-auto">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 flex-shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-semibold text-slate-900 mb-1">Total Privacy</h4>
                <p className="text-sm text-slate-500">Your documents are processed securely and deleted immediately after conversion.</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 flex-shrink-0">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-semibold text-slate-900 mb-1">Unlimited Conversions</h4>
                <p className="text-sm text-slate-500">Our free Python microservice backend handles any page size with no daily usage limits.</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
