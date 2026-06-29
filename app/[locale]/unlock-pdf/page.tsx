"use client";

import React, { useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import axios from 'axios';
import { UploadCloud, FileOutput, X, Loader2, ArrowLeft, Unlock } from 'lucide-react';

import SEO from '@/components/SEO';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  // document.body.appendChild(a); window.dispatchEvent(new CustomEvent('showDownloadReady', { detail: { url: a.href, filename: a.download } }));
  // URL revocation handled by modal // a.remove();
}

export default function UnlockPdfPage() {
  const [file, setFile]           = useState<File | null>(null);
  const [password, setPassword]   = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress]   = useState(0);
  const [statusMsg, setStatusMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver  = useCallback((e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); }, []);
  const handleDragLeave = useCallback((e: React.DragEvent) => { e.preventDefault(); setIsDragging(false); }, []);
  const handleDrop      = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false);
    const f = Array.from(e.dataTransfer.files).find(f => f.type === 'application/pdf');
    if (f) { setFile(f); }
  }, []);
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = Array.from(e.target.files ?? []).find(f => f.type === 'application/pdf');
    if (f) { setFile(f); }
  };
  const removeFile = () => { setFile(null); setPassword(''); setProgress(0); setStatusMsg(''); };

  const handleUnlock = async () => {
    if (!file || !password.trim()) return;
    setIsProcessing(true); setProgress(0); setStatusMsg('Decrypting PDF document…');

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('password', password);

      const res = await axios.post('/api/pdf/unlock', formData, {
        responseType: 'blob',
        timeout: 300_000,
        onUploadProgress: (e) => {
          if (e.total) {
            const pct = Math.round((e.loaded / e.total) * 100);
            setProgress(pct);
          }
        },
      });

      triggerDownload(res.data, file.name.replace(/\.pdf$/i, '_unlocked.pdf'));
    } catch (err: any) {
      const msg = err?.response?.data
        ? await err.response.data.text().catch(() => '')
        : '';
      let parsed: any = {};
      try { parsed = JSON.parse(msg); } catch {}
      alert(parsed?.error || err.message || 'Incorrect password. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex-grow flex flex-col items-center bg-[#fdfdfc] min-h-screen">
      <SEO 
        title="Unlock PDF Online - Remove PDF Password & Restrictions" 
        description="Decrypt password-protected PDF files online instantly for free. Remove security restrictions from your documents."
        canonical="/unlock-pdf"
        keywords="unlock pdf, remove pdf password, decrypt pdf, unlock protected pdf, remove pdf restrictions"
      />
      

      <main className="w-full flex flex-col items-center flex-grow pt-12 pb-24 px-4 md:px-8">
        <h1 className="text-3xl md:text-5xl font-bold text-slate-900 mb-4 tracking-tight text-center">Unlock PDF</h1>
        <p className="text-lg text-slate-500 mb-10 text-center max-w-xl">
          Remove PDF password protection instantly. Powered by QPDF on our enterprise processing server.
        </p>

        {!file ? (
          <div
            onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}
            className={`w-full max-w-4xl h-80 md:h-[400px] border-2 border-dashed rounded-3xl flex flex-col items-center justify-center transition-all duration-300 bg-slate-50/50 cursor-pointer ${isDragging ? 'border-blue-500 bg-blue-50/30' : 'border-slate-300 hover:border-slate-400'}`}
            onClick={() => fileInputRef.current?.click()}
          >
            <UploadCloud className={`w-20 h-20 mb-6 ${isDragging ? 'text-blue-500' : 'text-slate-300'}`} />
            <p className="text-lg font-semibold text-slate-600 mb-2">Drop your encrypted PDF here</p>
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
                <p className="text-xs text-slate-400 mt-0.5">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
              </div>
              {!isProcessing && (
                <button onClick={removeFile} className="p-2 bg-red-50 text-red-400 rounded-full hover:bg-red-100 transition-colors shrink-0">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Password input */}
            <div className="w-full bg-white border border-slate-200 rounded-2xl px-5 py-5 shadow-sm">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">Current Password</label>
              <div className="relative">
                <Unlock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="password" value={password} onChange={e => setPassword(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleUnlock()}
                  placeholder="Enter the current password…"
                  disabled={isProcessing}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                />
              </div>
            </div>

            {/* Progress */}
            {isProcessing && (
              <div className="w-full bg-white border border-slate-200 rounded-2xl px-5 py-4 shadow-sm">
                <div className="flex justify-between items-center mb-2">
                  <p className="text-sm font-medium text-slate-600">{statusMsg}</p>
                  <span className="text-sm font-bold text-blue-600">{progress}%</span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-blue-500 to-blue-400 rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
                </div>
              </div>
            )}

            {/* Action */}
            <button
              onClick={handleUnlock} disabled={isProcessing || !password.trim()}
              className={`flex items-center justify-center gap-3 w-full text-lg font-bold py-5 rounded-2xl transition-all duration-300 ${
                isProcessing || !password.trim()
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:shadow-xl hover:-translate-y-0.5'
              }`}
            >
              {isProcessing ? <><Loader2 className="w-5 h-5 animate-spin" /> Processing on secure server…</> : <><Unlock className="w-5 h-5" /> Unlock PDF</>}
            </button>
          </div>
        )}
      </main>

      <section className="w-full bg-white border-t border-slate-100 py-16 md:py-24 mt-auto">
        <div className="max-w-4xl mx-auto px-4 md:px-8 text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mb-4 tracking-tight">Remove PDF Password Instantly</h2>
          <p className="text-base md:text-lg text-slate-500 leading-relaxed max-w-2xl mx-auto">
            Decrypt your PDF document using QPDF on our secure enterprise server. Your files and passwords are never stored or logged.
          </p>
        </div>
      </section>
    </div>
  );
}
