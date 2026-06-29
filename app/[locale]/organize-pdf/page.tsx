"use client";

import React, { useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import { UploadCloud, FileOutput, X, Loader2, ShieldCheck, Zap, ArrowLeft, LayoutGrid } from 'lucide-react';

export default function OrganizePdfPage() {
  const [file, setFile] = useState<File | null>(null);
  const [pageOrder, setPageOrder] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const droppedFile = Array.from(e.dataTransfer.files).find(
        (f) => f.type === 'application/pdf'
      );
      if (droppedFile) setFile(droppedFile);
    }
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFile = Array.from(e.target.files).find(
        (f) => f.type === 'application/pdf'
      );
      if (selectedFile) setFile(selectedFile);
    }
  };

  const removeFile = () => {
    setFile(null);
    setPageOrder('');
  };

  const handleOrganize = async () => {
    if (!file) {
      alert('Please select a PDF file first.');
      return;
    }
    
    // Validate comma-separated numbers
    if (!pageOrder.match(/^(\s*\d+\s*,)*\s*\d+\s*$/)) {
      alert('Please enter a valid page order (e.g., 3,1,2).');
      return;
    }

    setIsProcessing(true);
    
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('order', pageOrder);

      const response = await fetch('/api/pdf/organize', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to organize PDF');
      }

      // Handle file download
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'najhipro_organized.pdf';
      // document.body.appendChild(a);
      window.dispatchEvent(new CustomEvent('showDownloadReady', { detail: { url: a.href, filename: a.download } }));
      // URL revocation handled by modal
      // a.remove();
      
    } catch (error: any) {
      console.error(error);
      alert(error.message || 'An error occurred while organizing your file. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex-grow flex flex-col items-center bg-[#fdfdfc] min-h-screen">
      
      {/* Header */}
      

      {/* Main Tool Area */}
      <main className="w-full flex flex-col items-center flex-grow pt-12 pb-24 px-4 md:px-8">
        
        <h1 className="text-3xl md:text-5xl font-bold text-slate-900 mb-4 tracking-tight text-center">Organize PDF</h1>
        <p className="text-lg text-slate-500 mb-10 text-center max-w-xl">
          Sort, rearrange, and reorder PDF pages to your liking.
        </p>

        {/* Drag and Drop Zone */}
        {!file ? (
          <div 
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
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
            <input 
              type="file" 
              accept="application/pdf" 
              className="hidden" 
              ref={fileInputRef}
              onChange={handleFileSelect}
            />
          </div>
        ) : (
          <div className="w-full max-w-xl flex flex-col items-center">
            
            {/* File Display */}
            <div className="w-full bg-white border border-slate-200 rounded-3xl p-8 flex flex-col items-center text-center shadow-sm relative mb-8">
              <button 
                onClick={removeFile}
                className="absolute top-4 right-4 p-2 bg-red-50 text-red-500 rounded-full hover:bg-red-100 transition-colors"
                title="Remove file"
              >
                <X className="w-5 h-5" />
              </button>
              <FileOutput className="w-16 h-16 text-blue-500 mb-4" />
              <h3 className="text-xl font-semibold text-slate-900 truncate w-full px-8">{file.name}</h3>
              <p className="text-sm text-slate-500 mt-2">{(file.size / 1024 / 1024).toFixed(2)} MB</p>

              {/* Order Input */}
              <div className="mt-8 w-full">
                <label className="block text-sm font-medium text-slate-700 mb-2 text-left">Desired page sequence (comma-separated)</label>
                <input
                  type="text"
                  value={pageOrder}
                  onChange={(e) => setPageOrder(e.target.value)}
                  placeholder="e.g. 3,1,2,5"
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                />
                <p className="text-xs text-slate-500 mt-2 text-left">Enter the order of pages as they should appear in the new PDF.</p>
              </div>
            </div>

            {/* Action Button */}
            <button 
              onClick={handleOrganize}
              disabled={isProcessing || !pageOrder.trim()}
              className={`flex items-center justify-center gap-3 w-full text-lg md:text-xl font-bold py-5 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] transition-all duration-300 ${
                isProcessing || !pageOrder.trim()
                  ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                  : 'bg-slate-900 hover:bg-slate-800 text-white hover:shadow-[0_12px_40px_rgb(0,0,0,0.16)] hover:-translate-y-1'
              }`}
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-6 h-6 animate-spin" />
                  Organizing...
                </>
              ) : (
                <>
                  <LayoutGrid className="w-6 h-6" />
                  Organize PDF
                </>
              )}
            </button>
          </div>
        )}
      </main>

      {/* SEO Section */}
      <section className="w-full bg-white border-t border-slate-100 py-16 md:py-24 mt-auto">
        <div className="max-w-4xl mx-auto px-4 md:px-8 text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mb-6 tracking-tight">Rearrange Pages Effortlessly</h2>
          <p className="text-base md:text-lg text-slate-600 mb-10 leading-relaxed">
            Sort and reorder the pages of your PDF document without any third-party desktop software. Our secure cloud engine processes the arrangement entirely in memory, guaranteeing absolute privacy.
          </p>
        </div>
      </section>

    </div>
  );
}
