"use client";

import React, { useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import axios from 'axios';
import { UploadCloud, File, ArrowLeft, GitCompare, CheckCircle2, Download, RefreshCw } from 'lucide-react';
import SEO from '@/components/SEO';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  // document.body.appendChild(a); window.dispatchEvent(new CustomEvent('showDownloadReady', { detail: { url: a.href, filename: a.download } }));
  // URL revocation handled by modal // a.remove();
}

export default function ComparePdfPage() {
  const [file1, setFile1] = useState<File | null>(null);
  const [file2, setFile2] = useState<File | null>(null);
  
  const [isDragging1, setIsDragging1] = useState(false);
  const [isDragging2, setIsDragging2] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMsg, setStatusMsg] = useState('');
  const [done, setDone] = useState(false);
  const [comparedBlob, setComparedBlob] = useState<Blob | null>(null);

  const fileInput1Ref = useRef<HTMLInputElement>(null);
  const fileInput2Ref = useRef<HTMLInputElement>(null);

  // Drag and Drop 1
  const handleDragOver1 = useCallback((e: React.DragEvent) => { e.preventDefault(); setIsDragging1(true); }, []);
  const handleDragLeave1 = useCallback((e: React.DragEvent) => { e.preventDefault(); setIsDragging1(false); }, []);
  const handleDrop1 = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setIsDragging1(false);
    const f = Array.from(e.dataTransfer.files).find(f => f.type === 'application/pdf');
    if (f) { setFile1(f); setDone(false); setComparedBlob(null); }
  }, []);

  // Drag and Drop 2
  const handleDragOver2 = useCallback((e: React.DragEvent) => { e.preventDefault(); setIsDragging2(true); }, []);
  const handleDragLeave2 = useCallback((e: React.DragEvent) => { e.preventDefault(); setIsDragging2(false); }, []);
  const handleDrop2 = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setIsDragging2(false);
    const f = Array.from(e.dataTransfer.files).find(f => f.type === 'application/pdf');
    if (f) { setFile2(f); setDone(false); setComparedBlob(null); }
  }, []);

  const handleFileSelect1 = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = Array.from(e.target.files ?? []).find(f => f.type === 'application/pdf');
    if (f) { setFile1(f); setDone(false); setComparedBlob(null); }
  };

  const handleFileSelect2 = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = Array.from(e.target.files ?? []).find(f => f.type === 'application/pdf');
    if (f) { setFile2(f); setDone(false); setComparedBlob(null); }
  };

  const resetAll = () => {
    setFile1(null);
    setFile2(null);
    setComparedBlob(null);
    setProgress(0);
    setDone(false);
    setStatusMsg('');
  };

  const handleCompare = async () => {
    if (!file1 || !file2) return;
    setIsProcessing(true);
    setProgress(15);
    setStatusMsg('Uploading and comparing PDF text layout...');

    try {
      const formData = new FormData();
      formData.append('file1', file1);
      formData.append('file2', file2);

      const res = await axios.post('/api/pdf/compare', formData, {
        responseType: 'blob',
        timeout: 300_000, // 5 minutes
        onUploadProgress: (e) => {
          if (e.total) {
            const pct = Math.min(85, Math.round((e.loaded / e.total) * 75) + 10);
            setProgress(pct);
          }
        },
      });

      setProgress(100);
      setStatusMsg('Differences computed successfully!');
      setComparedBlob(res.data);
      setDone(true);

      // Trigger download
      const filename = file2.name.replace(/\.pdf$/i, '_compared.pdf');
      triggerDownload(res.data, filename);
    } catch (err: any) {
      console.error(err);
      alert('Failed to compare documents. Ensure both are valid PDFs and try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const fmt = (b: number) => b < 1048576 ? `${(b / 1024).toFixed(0)} KB` : `${(b / 1048576).toFixed(2)} MB`;

  return (
    <div className="flex-grow flex flex-col bg-[#f8fafc] min-h-screen">
      <SEO 
        title="Compare PDF Online - Find Differences Between PDF Files" 
        description="Compare two PDF documents side-by-side online. Highlight added, deleted, or modified text automatically with visual highlights."
        canonical="/compare-pdf"
        keywords="compare pdf, pdf diff, compare two pdf files, find differences in pdf, online pdf comparison"
      />

      

      <main className="w-[95%] max-w-[1400px] mx-auto py-10 flex flex-col items-center flex-grow">
        <div className="text-center max-w-2xl mb-10">
          <h1 className="text-3xl md:text-5xl font-bold text-slate-900 mb-4 tracking-tight flex items-center justify-center gap-3">
            <GitCompare className="w-8 h-8 md:w-12 md:h-12 text-blue-600" />
            Compare PDF Files
          </h1>
          <p className="text-lg text-slate-500">
            Compare two versions of a PDF document to see changes. Green highlights indicate added content, while Red highlights indicate deleted content.
          </p>
        </div>

        {!done ? (
          <div className="w-full flex flex-col items-center gap-8">
            <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Document A (Original) */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col h-[350px]">
                <h3 className="text-lg font-bold text-slate-900 mb-3 flex items-center gap-2">
                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-slate-100 text-slate-700 text-xs font-bold">1</span>
                  Original Document (PDF A)
                </h3>
                {file1 ? (
                  <div className="flex-grow flex flex-col items-center justify-center bg-slate-50 rounded-xl border border-slate-150 p-6 relative">
                    <File className="w-16 h-16 text-blue-500 mb-2" />
                    <p className="font-semibold text-slate-800 text-center truncate max-w-xs">{file1.name}</p>
                    <p className="text-xs text-slate-400 mt-1">{fmt(file1.size)}</p>
                    <button 
                      onClick={() => setFile1(null)}
                      className="absolute top-3 right-3 text-sm font-semibold text-slate-400 hover:text-red-500 transition-colors"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div
                    onDragOver={handleDragOver1}
                    onDragLeave={handleDragLeave1}
                    onDrop={handleDrop1}
                    onClick={() => fileInput1Ref.current?.click()}
                    className={`flex-grow border-2 border-dashed rounded-xl flex flex-col items-center justify-center cursor-pointer transition-all ${
                      isDragging1 ? 'border-blue-500 bg-blue-50/50' : 'border-slate-300 hover:border-slate-400 bg-slate-50/30'
                    }`}
                  >
                    <UploadCloud className="w-12 h-12 text-slate-350 mb-3" />
                    <p className="font-semibold text-slate-700 text-sm">Drag & drop Original PDF</p>
                    <p className="text-xs text-slate-400 mt-1">or click to browse files</p>
                    <input type="file" ref={fileInput1Ref} onChange={handleFileSelect1} accept="application/pdf" className="hidden" />
                  </div>
                )}
              </div>

              {/* Document B (Compared) */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col h-[350px]">
                <h3 className="text-lg font-bold text-slate-900 mb-3 flex items-center gap-2">
                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-slate-100 text-slate-700 text-xs font-bold">2</span>
                  Modified Document (PDF B)
                </h3>
                {file2 ? (
                  <div className="flex-grow flex flex-col items-center justify-center bg-slate-50 rounded-xl border border-slate-150 p-6 relative">
                    <File className="w-16 h-16 text-green-500 mb-2" />
                    <p className="font-semibold text-slate-800 text-center truncate max-w-xs">{file2.name}</p>
                    <p className="text-xs text-slate-400 mt-1">{fmt(file2.size)}</p>
                    <button 
                      onClick={() => setFile2(null)}
                      className="absolute top-3 right-3 text-sm font-semibold text-slate-400 hover:text-red-500 transition-colors"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div
                    onDragOver={handleDragOver2}
                    onDragLeave={handleDragLeave2}
                    onDrop={handleDrop2}
                    onClick={() => fileInput2Ref.current?.click()}
                    className={`flex-grow border-2 border-dashed rounded-xl flex flex-col items-center justify-center cursor-pointer transition-all ${
                      isDragging2 ? 'border-green-500 bg-green-50/30' : 'border-slate-300 hover:border-slate-400 bg-slate-50/30'
                    }`}
                  >
                    <UploadCloud className="w-12 h-12 text-slate-350 mb-3" />
                    <p className="font-semibold text-slate-700 text-sm">Drag & drop Modified PDF</p>
                    <p className="text-xs text-slate-400 mt-1">or click to browse files</p>
                    <input type="file" ref={fileInput2Ref} onChange={handleFileSelect2} accept="application/pdf" className="hidden" />
                  </div>
                )}
              </div>

            </div>

            {/* Run Action */}
            <div className="w-full flex flex-col items-center gap-4">
              <button
                disabled={!file1 || !file2 || isProcessing}
                onClick={handleCompare}
                className="px-10 py-4 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-2xl font-bold shadow-lg hover:shadow-xl transition-all flex items-center gap-2.5 text-lg"
              >
                {isProcessing ? 'Processing Comparison...' : 'Compare Documents'}
              </button>

              {isProcessing && (
                <div className="w-full max-w-lg mt-6 bg-slate-200 h-2 rounded-full overflow-hidden">
                  <div className="bg-blue-600 h-full transition-all duration-300" style={{ width: `${progress}%` }} />
                </div>
              )}
              {isProcessing && <p className="text-sm font-medium text-slate-500">{statusMsg}</p>}
            </div>
          </div>
        ) : (
          <div className="w-full max-w-xl bg-white rounded-3xl border border-slate-200 shadow-xl p-8 flex flex-col items-center text-center">
            <CheckCircle2 className="w-20 h-20 text-emerald-500 mb-6" />
            <h2 className="text-2xl font-extrabold text-slate-900 mb-3">Comparison Complete!</h2>
            <p className="text-slate-500 mb-8 leading-relaxed">
              Your compared PDF has been created. Added elements are highlighted in <span className="font-semibold text-emerald-600">Green</span> and deleted elements in <span className="font-semibold text-rose-500">Red</span>.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 w-full">
              <button
                onClick={() => comparedBlob && triggerDownload(comparedBlob, file2?.name.replace(/\.pdf$/i, '_compared.pdf') || 'compared.pdf')}
                className="flex-grow py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-all shadow-md"
              >
                <Download className="w-5 h-5" /> Download PDF
              </button>
              <button
                onClick={resetAll}
                className="py-3.5 px-6 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-xl flex items-center justify-center gap-2 transition-all"
              >
                <RefreshCw className="w-4 h-4" /> Compare New Files
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
