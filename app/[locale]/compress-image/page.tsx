"use client";

import React, { useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import { UploadCloud, Image as ImageIcon, X, Loader2, ArrowLeft, Minimize } from 'lucide-react';

export default function CompressImagePage() {
  const [file, setFile] = useState<File | null>(null);
  const [quality, setQuality] = useState(60);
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
        (f) => f.type.startsWith('image/')
      );
      if (droppedFile) setFile(droppedFile);
      else alert('Please drop a valid image file');
    }
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFile = Array.from(e.target.files).find(
        (f) => f.type.startsWith('image/')
      );
      if (selectedFile) setFile(selectedFile);
    }
  };

  const removeFile = () => {
    setFile(null);
    setQuality(60);
  };

  const handleCompress = async () => {
    if (!file) {
      alert('Please select an image file first.');
      return;
    }

    setIsProcessing(true);
    
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('quality', quality.toString());

      const response = await fetch('/api/image/compress', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to compress image');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      
      const fileExtMatch = file.name.match(/\.(jpg|jpeg|png|webp)$/i);
      const ext = fileExtMatch ? fileExtMatch[0] : '.jpg';
      const baseName = file.name.replace(/\.[^/.]+$/, "");
      
      a.download = `${baseName}_compressed${ext}`;
      // document.body.appendChild(a);
      window.dispatchEvent(new CustomEvent('showDownloadReady', { detail: { url: a.href, filename: a.download } }));
      // URL revocation handled by modal
      // a.remove();
      
    } catch (error: any) {
      console.error(error);
      alert(error.message || 'An error occurred while compressing. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex-grow flex flex-col items-center bg-[#fdfdfc] min-h-screen">
      

      <main className="w-full flex flex-col items-center flex-grow pt-12 pb-24 px-4 md:px-8">
        <h1 className="text-3xl md:text-5xl font-bold text-slate-900 mb-4 tracking-tight text-center">Compress Image</h1>
        <p className="text-lg text-slate-500 mb-10 text-center max-w-xl">
          Reduce the file size of your images without losing visible quality.
        </p>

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
              Select Image
            </button>
            <p className="mt-6 text-slate-500 text-sm font-medium">or drop JPG, PNG, WEBP here</p>
            <input 
              type="file" 
              accept="image/jpeg, image/png, image/webp" 
              className="hidden" 
              ref={fileInputRef}
              onChange={handleFileSelect}
            />
          </div>
        ) : (
          <div className="w-full max-w-xl flex flex-col items-center">
            <div className="w-full bg-white border border-slate-200 rounded-3xl p-8 flex flex-col items-center text-center shadow-sm relative mb-8">
              <button 
                onClick={removeFile}
                className="absolute top-4 right-4 p-2 bg-red-50 text-red-500 rounded-full hover:bg-red-100 transition-colors"
                title="Remove file"
              >
                <X className="w-5 h-5" />
              </button>
              <ImageIcon className="w-16 h-16 text-blue-500 mb-4" />
              <h3 className="text-xl font-semibold text-slate-900 truncate w-full px-8">{file.name}</h3>
              <p className="text-sm text-slate-500 mt-2">{(file.size / 1024 / 1024).toFixed(2)} MB</p>

              <div className="mt-8 w-full text-left">
                <div className="flex justify-between items-center mb-4">
                  <label className="block text-sm font-medium text-slate-700">Compression Level</label>
                  <span className="text-sm font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded-md">{quality}%</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="100"
                  value={quality}
                  onChange={(e) => setQuality(parseInt(e.target.value))}
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                />
                <div className="flex justify-between text-xs text-slate-400 mt-2 font-medium">
                  <span>Smallest Size</span>
                  <span>Best Quality</span>
                </div>
              </div>
            </div>

            <button 
              onClick={handleCompress}
              disabled={isProcessing}
              className={`flex items-center justify-center gap-3 w-full text-lg md:text-xl font-bold py-5 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] transition-all duration-300 ${
                isProcessing
                  ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                  : 'bg-slate-900 hover:bg-slate-800 text-white hover:shadow-[0_12px_40px_rgb(0,0,0,0.16)] hover:-translate-y-1'
              }`}
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-6 h-6 animate-spin" />
                  Compressing...
                </>
              ) : (
                <>
                  <Minimize className="w-6 h-6" />
                  Compress Image
                </>
              )}
            </button>
          </div>
        )}
      </main>

      <section className="w-full bg-white border-t border-slate-100 py-16 md:py-24 mt-auto">
        <div className="max-w-4xl mx-auto px-4 md:px-8 text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mb-6 tracking-tight">Best Image Compressor</h2>
          <p className="text-base md:text-lg text-slate-600 mb-10 leading-relaxed">
            Shrink the file size of your images effortlessly for faster web loading and easier sharing. Our stateless cloud engine optimizes your photos securely without saving them.
          </p>
        </div>
      </section>
    </div>
  );
}
