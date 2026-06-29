"use client";

import React, { useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import { UploadCloud, Image as ImageIcon, X, Loader2, ShieldCheck, Zap, ArrowLeft, FileText } from 'lucide-react';

export default function JpgToPdfPage() {
  const [files, setFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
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
      const droppedFiles = Array.from(e.dataTransfer.files).filter(
        (file) => file.type === 'image/jpeg' || file.type === 'image/png'
      );
      setFiles((prev) => [...prev, ...droppedFiles]);
    }
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFiles = Array.from(e.target.files).filter(
        (file) => file.type === 'image/jpeg' || file.type === 'image/png'
      );
      setFiles((prev) => [...prev, ...selectedFiles]);
    }
  };

  const removeFile = (indexToRemove: number) => {
    setFiles((prev) => prev.filter((_, index) => index !== indexToRemove));
  };

  const handleConvert = async () => {
    if (files.length === 0) {
      alert('Please select at least 1 image to convert.');
      return;
    }

    setIsConverting(true);
    
    try {
      const formData = new FormData();
      files.forEach((file) => {
        formData.append('files', file);
      });

      const response = await fetch('/api/pdf/jpg-to-pdf', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to convert images');
      }

      // Handle file download
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'najhipro_converted.pdf';
      // document.body.appendChild(a);
      window.dispatchEvent(new CustomEvent('showDownloadReady', { detail: { url: a.href, filename: a.download } }));
      // URL revocation handled by modal
      // a.remove();
      
    } catch (error: any) {
      console.error(error);
      alert(error.message || 'An error occurred while converting your files. Please try again.');
    } finally {
      setIsConverting(false);
    }
  };

  return (
    <div className="flex-grow flex flex-col items-center bg-[#fdfdfc] min-h-screen">
      
      {/* Header */}
      

      {/* Main Tool Area */}
      <main className="w-full flex flex-col items-center flex-grow pt-12 pb-24 px-4 md:px-8">
        
        <h1 className="text-3xl md:text-5xl font-bold text-slate-900 mb-4 tracking-tight text-center">JPG to PDF</h1>
        <p className="text-lg text-slate-500 mb-10 text-center max-w-xl">
          Convert JPG and PNG images to PDF in seconds. Easily combine multiple images into a single document.
        </p>

        {/* Drag and Drop Zone */}
        {!files.length ? (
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
              Select JPG images
            </button>
            <p className="mt-6 text-slate-500 text-sm font-medium">or drop images here</p>
            <input 
              type="file" 
              multiple 
              accept="image/jpeg, image/png" 
              className="hidden" 
              ref={fileInputRef}
              onChange={handleFileSelect}
            />
          </div>
        ) : (
          <div className="w-full max-w-4xl flex flex-col items-center">
            {/* File List */}
            <div className="w-full grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 mb-10">
              {files.map((file, idx) => (
                <div key={idx} className="relative group bg-white border border-slate-200 rounded-2xl p-4 flex flex-col items-center text-center shadow-sm hover:shadow-md transition-shadow overflow-hidden">
                  <button 
                    onClick={() => removeFile(idx)}
                    className="absolute top-2 right-2 p-1.5 bg-red-50 text-red-500 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-100 z-10"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <div className="w-20 h-20 mb-3 bg-slate-100 rounded-xl flex items-center justify-center overflow-hidden">
                    <img src={URL.createObjectURL(file)} alt="thumbnail" className="object-cover w-full h-full" />
                  </div>
                  <span className="text-sm font-medium text-slate-700 truncate w-full" title={file.name}>
                    {file.name}
                  </span>
                  <span className="text-xs text-slate-400 mt-1">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </span>
                </div>
              ))}
              
              {/* Add more files button inside grid */}
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-4 flex flex-col items-center justify-center text-slate-500 hover:text-blue-600 hover:border-blue-400 hover:bg-blue-50 transition-colors min-h-[160px]"
              >
                <div className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center mb-2">
                  <span className="text-2xl font-light">+</span>
                </div>
                <span className="text-sm font-semibold">Add more</span>
              </button>
            </div>
            
            <input 
              type="file" 
              multiple 
              accept="image/jpeg, image/png" 
              className="hidden" 
              ref={fileInputRef}
              onChange={handleFileSelect}
            />

            {/* Convert Action */}
            <button 
              onClick={handleConvert}
              disabled={isConverting || files.length === 0}
              className={`flex items-center gap-3 text-lg md:text-xl font-bold py-5 px-12 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] transition-all duration-300 ${
                isConverting || files.length === 0
                  ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                  : 'bg-slate-900 hover:bg-slate-800 text-white hover:shadow-[0_12px_40px_rgb(0,0,0,0.16)] hover:-translate-y-1'
              }`}
            >
              {isConverting ? (
                <>
                  <Loader2 className="w-6 h-6 animate-spin" />
                  Converting...
                </>
              ) : (
                <>
                  <FileText className="w-6 h-6" />
                  Convert to PDF
                </>
              )}
            </button>
          </div>
        )}
      </main>

      {/* SEO & Trust Section below the tool */}
      <section className="w-full bg-white border-t border-slate-100 py-16 md:py-24 mt-auto">
        <div className="max-w-4xl mx-auto px-4 md:px-8 text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mb-6 tracking-tight">Fast JPG to PDF Converter</h2>
          <p className="text-base md:text-lg text-slate-600 mb-10 leading-relaxed">
            Convert JPG, JPEG, and PNG images to PDF files easily and reliably. Your files are processed entirely in-memory using our secure enterprise-grade architecture. No images are permanently stored on our servers, and all temporary memory is wiped immediately after your PDF document is downloaded.
          </p>
          
          <div className="grid sm:grid-cols-2 gap-8 text-left max-w-2xl mx-auto">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 flex-shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-semibold text-slate-900 mb-1">Absolute Privacy</h4>
                <p className="text-sm text-slate-500">Stateless processing means your files are never saved to our hard drives. 100% confidential.</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 flex-shrink-0">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-semibold text-slate-900 mb-1">Lightning Fast</h4>
                <p className="text-sm text-slate-500">Our native Node.js engines process heavy images in milliseconds without slowing down your computer.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
