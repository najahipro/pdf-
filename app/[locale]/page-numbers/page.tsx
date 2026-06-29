"use client";

import React, { useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import { UploadCloud, FileOutput, X, Loader2, ArrowLeft, ListOrdered } from 'lucide-react';

type Position = 'bottom-left' | 'bottom-center' | 'bottom-right';

// Mini-page position config ─────────────────────────────────────────
const POSITIONS: { id: Position; label: string; dotClass: string }[] = [
  { id: 'bottom-left',   label: 'Bottom Left',   dotClass: 'bottom-2 left-2' },
  { id: 'bottom-center', label: 'Bottom Center', dotClass: 'bottom-2 left-1/2 -translate-x-1/2' },
  { id: 'bottom-right',  label: 'Bottom Right',  dotClass: 'bottom-2 right-2' },
];

export default function PageNumbersPage() {
  const [file, setFile]           = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [position, setPosition]   = useState<Position>('bottom-center');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── Drag & Drop ──────────────────────────────────────────────────
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation(); setIsDragging(true);
  }, []);
  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation(); setIsDragging(false);
  }, []);
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation(); setIsDragging(false);
    const f = Array.from(e.dataTransfer.files).find(f => f.type === 'application/pdf');
    if (f) setFile(f);
  }, []);
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = Array.from(e.target.files ?? []).find(f => f.type === 'application/pdf');
    if (f) setFile(f);
  };
  const removeFile = () => setFile(null);

  // ── Submit ───────────────────────────────────────────────────────
  const handleAddNumbers = async () => {
    if (!file) return;
    setIsProcessing(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('position', position);          // ← send chosen position

      const response = await fetch('/api/pdf/page-numbers', { method: 'POST', body: formData });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Failed to add page numbers');
      }

      const blob = await response.blob();
      const url  = URL.createObjectURL(blob);
      const a    = Object.assign(document.createElement('a'), { href: url, download: 'najahipro_numbered.pdf' });
      // document.body.appendChild(a); window.dispatchEvent(new CustomEvent('showDownloadReady', { detail: { url: a.href, filename: a.download } })); // URL revocation handled by modal // a.remove();
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'An error occurred. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex-grow flex flex-col items-center bg-[#fdfdfc] min-h-screen">

      {/* Header */}
      

      {/* Main Tool */}
      <main className="w-full flex flex-col items-center flex-grow pt-12 pb-24 px-4 md:px-8">

        <h1 className="text-3xl md:text-5xl font-bold text-slate-900 mb-4 tracking-tight text-center">Add Page Numbers</h1>
        <p className="text-lg text-slate-500 mb-10 text-center max-w-xl">
          Choose a position, select your PDF, and download a perfectly numbered document in seconds.
        </p>

        {!file ? (
          /* ── Upload Zone ────────────────────────────────────────── */
          <div
            onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}
            className={`w-full max-w-4xl h-80 md:h-[400px] border-2 border-dashed rounded-3xl flex flex-col items-center justify-center transition-all duration-300 bg-slate-50/50 ${
              isDragging ? 'border-blue-500 bg-blue-50/30' : 'border-slate-300 hover:border-slate-400'
            }`}
          >
            <UploadCloud className={`w-20 h-20 mb-6 transition-colors duration-300 ${isDragging ? 'text-blue-500' : 'text-slate-300'}`} />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="bg-blue-600 hover:bg-blue-700 text-white text-lg md:text-xl font-semibold py-4 px-10 rounded-2xl shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
            >
              Select PDF file
            </button>
            <p className="mt-6 text-slate-500 text-sm font-medium">or drop PDF here</p>
            <input type="file" accept="application/pdf" className="hidden" ref={fileInputRef} onChange={handleFileSelect} />
          </div>
        ) : (
          /* ── Settings + Action Panel ────────────────────────────── */
          <div className="w-full max-w-xl flex flex-col items-center gap-6">

            {/* File chip */}
            <div className="w-full bg-white border border-slate-200 rounded-2xl px-6 py-4 flex items-center gap-4 shadow-sm">
              <FileOutput className="w-9 h-9 text-blue-500 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-slate-800 truncate">{file.name}</p>
                <p className="text-xs text-slate-400 mt-0.5">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
              </div>
              <button
                onClick={removeFile}
                className="p-2 bg-red-50 text-red-500 rounded-full hover:bg-red-100 transition-colors shrink-0"
                title="Remove file"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* ── Visual Position Selector ─────────────────────────── */}
            <div className="w-full bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
              <p className="text-sm font-semibold text-slate-700 mb-5 uppercase tracking-wider">
                Number Position
              </p>

              <div className="flex items-end justify-center gap-5">
                {POSITIONS.map(({ id, label, dotClass }) => {
                  const isActive = position === id;
                  return (
                    <button
                      key={id}
                      onClick={() => setPosition(id)}
                      className="flex flex-col items-center gap-3 group focus:outline-none"
                      title={label}
                    >
                      {/* Mini PDF page */}
                      <div
                        className={`relative w-20 h-28 rounded-md shadow-md transition-all duration-200 ${
                          isActive
                            ? 'ring-2 ring-blue-500 ring-offset-2 bg-white'
                            : 'bg-white ring-1 ring-slate-200 group-hover:ring-slate-300 group-hover:shadow-lg'
                        }`}
                      >
                        {/* Fake lines to mimic text content */}
                        <div className="absolute top-3 left-3 right-3 flex flex-col gap-1.5">
                          <div className="h-1.5 rounded-full bg-slate-100 w-full" />
                          <div className="h-1.5 rounded-full bg-slate-100 w-4/5" />
                          <div className="h-1.5 rounded-full bg-slate-100 w-full" />
                          <div className="h-1.5 rounded-full bg-slate-100 w-3/5" />
                        </div>

                        {/* Page number indicator dot/label */}
                        <div
                          className={`absolute ${dotClass} flex items-center justify-center w-5 h-5 rounded-full text-[9px] font-bold leading-none transition-all duration-200 ${
                            isActive
                              ? 'bg-blue-500 text-white shadow-sm shadow-blue-200'
                              : 'bg-slate-200 text-slate-500 group-hover:bg-slate-300'
                          }`}
                        >
                          1
                        </div>
                      </div>

                      {/* Label */}
                      <span className={`text-xs font-medium transition-colors ${isActive ? 'text-blue-600' : 'text-slate-400 group-hover:text-slate-600'}`}>
                        {label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ── Action Button ─────────────────────────────────────── */}
            <button
              onClick={handleAddNumbers}
              disabled={isProcessing}
              className={`flex items-center justify-center gap-3 w-full text-lg md:text-xl font-bold py-5 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] transition-all duration-300 ${
                isProcessing
                  ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                  : 'bg-slate-900 hover:bg-slate-800 text-white hover:shadow-[0_12px_40px_rgb(0,0,0,0.16)] hover:-translate-y-1'
              }`}
            >
              {isProcessing ? (
                <><Loader2 className="w-6 h-6 animate-spin" /> Processing...</>
              ) : (
                <><ListOrdered className="w-6 h-6" /> Add Page Numbers</>
              )}
            </button>
          </div>
        )}
      </main>

      {/* SEO Footer */}
      <section className="w-full bg-white border-t border-slate-100 py-16 md:py-24 mt-auto">
        <div className="max-w-4xl mx-auto px-4 md:px-8 text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mb-6 tracking-tight">Number PDFs Fast</h2>
          <p className="text-base md:text-lg text-slate-600 mb-10 leading-relaxed">
            Easily insert sequential page numbers onto your PDF documents. Choose bottom-left, center, or right placement. Your files are manipulated entirely in our server's RAM without being permanently stored.
          </p>
        </div>
      </section>

    </div>
  );
}
