"use client";

import React, { useState, useRef, useCallback, useEffect } from 'react';
import Link from 'next/link';
import axios from 'axios';
import { UploadCloud, FileOutput, X, Loader2, ArrowLeft, Minimize2, CheckCircle2, AlertCircle } from 'lucide-react';

function triggerDownload(jobId: string, filename: string) {
  const url = `/api/pdf/async-download/${jobId}`;
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  // document.body.appendChild(a); 
  window.dispatchEvent(new CustomEvent('showDownloadReady', { detail: { url: a.href, filename: a.download } }));
  // a.remove();
}

export default function CompressPdfAsyncPage() {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMsg, setStatusMsg] = useState('');
  const [done, setDone] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Clean up poll interval on unmount
  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); }, []);
  const handleDragLeave = useCallback((e: React.DragEvent) => { e.preventDefault(); setIsDragging(false); }, []);
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false);
    const f = Array.from(e.dataTransfer.files).find(f => f.type === 'application/pdf');
    if (f) { setFile(f); setDone(false); setErrorMsg(''); }
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = Array.from(e.target.files ?? []).find(f => f.type === 'application/pdf');
    if (f) { setFile(f); setDone(false); setErrorMsg(''); }
  };

  const removeFile = () => {
    setFile(null);
    setProgress(0);
    setDone(false);
    setStatusMsg('');
    setErrorMsg('');
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
  };

  const fmt = (b: number) => b < 1048576 ? `${(b / 1024).toFixed(0)} KB` : `${(b / 1048576).toFixed(2)} MB`;

  const handleCompressAsync = async () => {
    if (!file) return;
    setIsProcessing(true);
    setProgress(5);
    setDone(false);
    setErrorMsg('');
    setStatusMsg('Uploading file to gateway...');

    try {
      const formData = new FormData();
      formData.append('file', file);

      // 1. Submit job to Next.js API route (which forwards to .NET microservice)
      const res = await axios.post('/api/pdf/async-compress', formData, {
        onUploadProgress: (e) => {
          if (e.total) {
            const pct = Math.round((e.loaded / e.total) * 15); // limit upload progress display to 15%
            setProgress(pct);
          }
        },
      });

      const { jobId, status } = res.data;
      setStatusMsg('Enqueued. Waiting for C# Background Service worker...');
      setProgress(20);

      // 2. Poll the status API route until completion or failure
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);

      pollIntervalRef.current = setInterval(async () => {
        try {
          const statusRes = await axios.get(`/api/pdf/async-status/${jobId}`);
          const { status: jobStatus, progress: jobProgress, errorMessage } = statusRes.data;

          if (jobStatus === 'Queued') {
            setProgress(25);
            setStatusMsg('Waiting in CPU Task Queue...');
          } else if (jobStatus === 'Processing') {
            // Scale C# microservice progress (0-100) to UI progress range (30-90)
            const scaledProgress = 30 + Math.round(jobProgress * 0.6);
            setProgress(scaledProgress);
            setStatusMsg(`Processing PDF formulas on .NET microservice... (${jobProgress}%)`);
          } else if (jobStatus === 'Completed') {
            if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
            setProgress(100);
            setStatusMsg('Processing complete! Initiating download...');
            setDone(true);
            setIsProcessing(false);
            
            // Trigger download of the output PDF
            triggerDownload(jobId, `najahipro_compressed_${file.name}`);
          } else if (jobStatus === 'Failed') {
            if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
            setIsProcessing(false);
            setErrorMsg(errorMessage || 'The C# background worker failed to process this PDF.');
          }
        } catch (pollErr: any) {
          console.error('Polling error:', pollErr);
          // Don't kill the polling immediately unless it repeatedly fails
        }
      }, 1000); // Poll every 1 second

    } catch (err: any) {
      console.error(err);
      setIsProcessing(false);
      setErrorMsg(err.response?.data?.error || err.message || 'Failed to submit compression job.');
    }
  };

  return (
    <div className="flex-grow flex flex-col items-center bg-[#fdfdfc] min-h-screen">
      

      <main className="w-full flex flex-col items-center flex-grow pt-12 pb-24 px-4 md:px-8">
        <div className="flex items-center gap-2 px-3 py-1 bg-blue-50 text-blue-700 text-xs font-semibold rounded-full mb-4">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
          </span>
          Asynchronous Job Worker Enabled
        </div>
        <h1 className="text-3xl md:text-5xl font-bold text-slate-900 mb-4 tracking-tight text-center">Asynchronous Compress PDF</h1>
        <p className="text-lg text-slate-500 mb-10 text-center max-w-xl">
          Powered by our isolated C# .NET Core Microservice with concurrent background queues to avoid blocking server functions.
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

            {/* Engine badge */}
            <div className="w-full bg-white border border-slate-200 rounded-2xl px-5 py-4 shadow-sm flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-indigo-50 flex items-center justify-center shrink-0">
                <Minimize2 className="w-4 h-4 text-indigo-600" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-700">C# PDFSharpCore Engine</p>
                <p className="text-xs text-slate-400">Asynchronous processing via .NET 8 Web API</p>
              </div>
            </div>

            {/* Progress */}
            {isProcessing && (
              <div className="w-full bg-white border border-slate-200 rounded-2xl px-5 py-4 shadow-sm">
                <div className="flex justify-between items-center mb-2">
                  <p className="text-sm font-medium text-slate-600 truncate max-w-[80%]">{statusMsg}</p>
                  <span className="text-sm font-bold text-blue-600">{progress}%</span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full transition-all duration-500" 
                    style={{ width: `${progress}%` }} 
                  />
                </div>
              </div>
            )}

            {/* Success */}
            {done && !isProcessing && (
              <div className="w-full bg-emerald-50 border border-emerald-200 rounded-2xl px-5 py-4 flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                <p className="text-sm font-semibold text-emerald-700">Processed PDF downloaded successfully!</p>
              </div>
            )}

            {/* Error Message */}
            {errorMsg && (
              <div className="w-full bg-rose-50 border border-rose-200 rounded-2xl px-5 py-4 flex items-center gap-3">
                <AlertCircle className="w-5 h-5 text-rose-500 shrink-0" />
                <p className="text-sm font-semibold text-rose-700">{errorMsg}</p>
              </div>
            )}

            {/* Action */}
            <button
              onClick={handleCompressAsync} disabled={isProcessing}
              className={`flex items-center justify-center gap-3 w-full text-lg font-bold py-5 rounded-2xl transition-all duration-300 ${
                isProcessing
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg hover:shadow-xl hover:-translate-y-0.5'
              }`}
            >
              {isProcessing ? (
                <><Loader2 className="w-5 h-5 animate-spin" /> Processing Asynchronously...</>
              ) : (
                <><Minimize2 className="w-5 h-5" /> Compress PDF (Async)</>
              )}
            </button>
          </div>
        )}
      </main>

      <section className="w-full bg-white border-t border-slate-100 py-16 md:py-24 mt-auto">
        <div className="max-w-4xl mx-auto px-4 md:px-8 text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mb-4 tracking-tight">Non-Blocking PDF Processing</h2>
          <p className="text-base md:text-lg text-slate-500 leading-relaxed max-w-2xl mx-auto">
            Traditional servers block the connection while generating heavy PDFs, leading to timeouts. Our isolated C# microservice handles jobs in a background task queue, letting Next.js return responses instantly.
          </p>
        </div>
      </section>
    </div>
  );
}
