"use client";

import React, { useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import { UploadCloud, FileOutput, X, Loader2, ShieldCheck, Zap, ArrowLeft, Presentation } from 'lucide-react';
import axios from 'axios';

export default function PowerpointToPdfPage() {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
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
        (f) => f.name.endsWith('.ppt') || f.name.endsWith('.pptx') || f.type === 'application/vnd.ms-powerpoint' || f.type === 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
      );
      if (droppedFile) setFile(droppedFile);
      else alert('Please drop a valid PowerPoint document (.ppt or .pptx)');
    }
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFile = Array.from(e.target.files).find(
        (f) => f.name.endsWith('.ppt') || f.name.endsWith('.pptx') || f.type === 'application/vnd.ms-powerpoint' || f.type === 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
      );
      if (selectedFile) setFile(selectedFile);
    }
  };

  const removeFile = () => {
    setFile(null);
    setUploadProgress(0);
  };

  const executeGotenbergConversion = async () => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 1800000); // 30 minutes

    const formData = new FormData();
    formData.append('files', file!, file!.name);

    const response = await axios.post('https://najahipro-najahipro-pdf-bot.hf.space/forms/libreoffice/convert', formData, {
      responseType: 'blob',
      signal: controller.signal,
      onUploadProgress: (progressEvent) => {
        if (progressEvent.total) {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadProgress(percentCompleted);
        }
      }
    });

    clearTimeout(timeoutId);
    return response.data;
  };

  const handleConvert = async () => {
    if (!file) {
      alert('Please select a PowerPoint document first.');
      return;
    }

    setIsConverting(true);
    setUploadProgress(0);
    
    // 1. Size Check: Bypass Vercel limit (4.5MB)
    const MAX_VERCEL_PAYLOAD = 4.5 * 1024 * 1024;
    const isLargeFile = file.size > MAX_VERCEL_PAYLOAD;

    try {
      let pdfBlobData;

      if (isLargeFile) {
        // Direct Client-to-External-Server for Large Files
        pdfBlobData = await executeGotenbergConversion();
      } else {
        // Primary Premium Route for Smaller Files
        try {
          const formData = new FormData();
          formData.append('file', file);
          
          // Determine ConvertAPI format based on extension
          const format = file.name.toLowerCase().endsWith('.ppt') ? 'ppt' : 'pptx';
          formData.append('format', format);

          const response = await axios.post('/api/pdf/premium-convert', formData, {
            responseType: 'blob',
            onUploadProgress: (progressEvent) => {
              if (progressEvent.total) {
                const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                setUploadProgress(percentCompleted);
              }
            }
          });
          pdfBlobData = response.data;
        } catch (premiumError) {
          console.warn('Premium Route Failed. Falling back to Gotenberg...', premiumError);
          setUploadProgress(0); // Reset progress for the fallback retry
          pdfBlobData = await executeGotenbergConversion();
        }
      }

      // Handle download
      const pdfBlob = new Blob([pdfBlobData], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(pdfBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.name.replace(/\.pptx?$/i, '.pdf');
      // document.body.appendChild(a);
      window.dispatchEvent(new CustomEvent('showDownloadReady', { detail: { url: a.href, filename: a.download } }));
      // URL revocation handled by modal
      // a.remove();
      
    } catch (error: any) {
      console.error(error);
      if (axios.isCancel(error) || error.name === 'AbortError') {
        alert('The conversion timed out because the file was too large or your connection is slow. Please try again.');
      } else {
        alert(error.response?.data?.error || error.message || 'An error occurred while converting your file. Please try again.');
      }
    } finally {
      setIsConverting(false);
      setUploadProgress(0);
    }
  };

  return (
    <div className="flex-grow flex flex-col items-center bg-[#fdfdfc] min-h-screen">
      
      {/* Header */}
      

      {/* Main Tool Area */}
      <main className="w-full flex flex-col items-center flex-grow pt-12 pb-24 px-4 md:px-8">
        
        <h1 className="text-3xl md:text-5xl font-bold text-slate-900 mb-4 tracking-tight text-center">PowerPoint to PDF</h1>
        <p className="text-lg text-slate-500 mb-10 text-center max-w-xl">
          Make PPT and PPTX files easy to read by converting them to PDF.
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
              Select PPT file
            </button>
            <p className="mt-6 text-slate-500 text-sm font-medium">or drop PPT/PPTX here</p>
            <input 
              type="file" 
              accept=".ppt,.pptx,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation" 
              className="hidden" 
              ref={fileInputRef}
              onChange={handleFileSelect}
            />
          </div>
        ) : (
          <div className="w-full max-w-xl flex flex-col items-center">
            
            {/* File Display */}
            <div className="w-full bg-white border border-slate-200 rounded-3xl p-8 flex flex-col items-center text-center shadow-sm relative mb-8">
              {!isConverting && (
                <button 
                  onClick={removeFile}
                  className="absolute top-4 right-4 p-2 bg-red-50 text-red-500 rounded-full hover:bg-red-100 transition-colors"
                  title="Remove file"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
              <Presentation className="w-16 h-16 text-blue-500 mb-4" />
              <h3 className="text-xl font-semibold text-slate-900 truncate w-full px-8">{file.name}</h3>
              <p className="text-sm text-slate-500 mt-2">{(file.size / 1024 / 1024).toFixed(2)} MB</p>

              {/* Progress Bar UI */}
              {isConverting && (
                <div className="w-full mt-6 px-4">
                  <div className="flex justify-between text-sm font-medium mb-2">
                    <span className={uploadProgress === 100 ? "text-slate-600" : "text-blue-600"}>
                      {uploadProgress < 100 ? `Uploading document... ${uploadProgress}%` : 'Processing document... Please wait, this may take a moment.'}
                    </span>
                  </div>
                  <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden relative">
                    <div 
                      className={`h-full rounded-full transition-all duration-300 ease-out ${uploadProgress === 100 ? 'bg-indigo-500 animate-pulse' : 'bg-blue-500'}`}
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Convert Action */}
            <button 
              onClick={handleConvert}
              disabled={isConverting}
              className={`flex items-center justify-center gap-3 w-full text-lg md:text-xl font-bold py-5 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] transition-all duration-300 ${
                isConverting
                  ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                  : 'bg-slate-900 hover:bg-slate-800 text-white hover:shadow-[0_12px_40px_rgb(0,0,0,0.16)] hover:-translate-y-1'
              }`}
            >
              {isConverting ? (
                <>
                  <Loader2 className="w-6 h-6 animate-spin" />
                  {uploadProgress < 100 ? 'Uploading...' : 'Converting...'}
                </>
              ) : (
                <>
                  <FileOutput className="w-6 h-6" />
                  Convert to PDF
                </>
              )}
            </button>
          </div>
        )}
      </main>

      {/* SEO Section */}
      <section className="w-full bg-white border-t border-slate-100 py-16 md:py-24 mt-auto">
        <div className="max-w-4xl mx-auto px-4 md:px-8 text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mb-6 tracking-tight">Best PowerPoint to PDF Converter</h2>
          <p className="text-base md:text-lg text-slate-600 mb-10 leading-relaxed">
            Convert your Microsoft PowerPoint presentations to PDF online while maintaining the original formatting perfectly intact. Securely powered by our enterprise cloud architecture.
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
                <h4 className="font-semibold text-slate-900 mb-1">Flawless Accuracy</h4>
                <p className="text-sm text-slate-500">We utilize LibreOffice engine to guarantee perfect MS Office formatting retention.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
