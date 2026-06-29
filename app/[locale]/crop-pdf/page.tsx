"use client";

import React, { useState, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import axios from 'axios';
import { UploadCloud, File, ArrowLeft, Crop, CheckCircle2, Download, RefreshCw, ZoomIn, ZoomOut, Loader2 } from 'lucide-react';
import { Document, Page, pdfjs } from 'react-pdf';
import SEO from '@/components/SEO';

import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

// Set up pdfjs worker
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface CropBox {
  x: number; // PDF points
  y: number; // PDF points
  width: number; // PDF points
  height: number; // PDF points
}

interface PageSize {
  width: number;
  height: number;
}

interface InteractionState {
  type: 'move' | 'resize';
  handle?: string; // 'tl', 'tr', 'bl', 'br', 't', 'b', 'l', 'r'
  startX: number;
  startY: number;
  startCropX: number;
  startCropY: number;
  startCropW: number;
  startCropH: number;
}

export default function CropPdfPage() {
  const [file, setFile] = useState<File | null>(null);
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [scale, setScale] = useState(1.1);
  const [done, setDone] = useState(false);
  const [croppedBlob, setCroppedBlob] = useState<Blob | null>(null);

  // Total pages
  const [numPages, setNumPages] = useState<number | null>(null);

  // Crop Mode: 'all' or 'specific'
  const [cropMode, setCropMode] = useState<'all' | 'specific'>('all');
  const [pageRange, setPageRange] = useState('');

  // Crop Box & Page native sizes
  const [cropBox, setCropBox] = useState<CropBox | null>(null);
  const [pageSize, setPageSize] = useState<PageSize | null>(null);

  // Interaction State
  const [interaction, setInteraction] = useState<InteractionState | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setFileUrl(url);
    setCropBox(null);
    setPageSize(null);
    setDone(false);
    setCroppedBlob(null);
    setCropMode('all');
    setPageRange('');
    setNumPages(null);
    return () => {}; // URL revocation handled by modal
  }, [file]);

  const handleDragOver = useCallback((e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); }, []);
  const handleDragLeave = useCallback((e: React.DragEvent) => { e.preventDefault(); setIsDragging(false); }, []);
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false);
    const f = Array.from(e.dataTransfer.files).find(f => f.type === 'application/pdf');
    if (f) setFile(f);
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = Array.from(e.target.files ?? []).find(f => f.type === 'application/pdf');
    if (f) setFile(f);
  };

  // Drag and Resize handler loop
  useEffect(() => {
    if (!interaction || !pageSize) return;

    const handleMouseMoveGlobal = (e: MouseEvent) => {
      const container = overlayRef.current;
      if (!container) return;

      const rect = container.getBoundingClientRect();
      const scaleX = pageSize.width / rect.width;
      const scaleY = pageSize.height / rect.height;

      const deltaX = (e.clientX - interaction.startX) * scaleX;
      const deltaY = (e.clientY - interaction.startY) * scaleY;

      if (interaction.type === 'move') {
        const newX = Math.max(0, Math.min(pageSize.width - interaction.startCropW, interaction.startCropX + deltaX));
        const newY = Math.max(0, Math.min(pageSize.height - interaction.startCropH, interaction.startCropY + deltaY));
        setCropBox({
          x: newX,
          y: newY,
          width: interaction.startCropW,
          height: interaction.startCropH
        });
      } else {
        let newX = interaction.startCropX;
        let newY = interaction.startCropY;
        let newW = interaction.startCropW;
        let newH = interaction.startCropH;

        const h = interaction.handle;
        const minSize = 20;

        if (h?.includes('l')) {
          const possibleW = interaction.startCropW - deltaX;
          if (possibleW >= minSize) {
            newX = interaction.startCropX + deltaX;
            newW = possibleW;
          }
        }
        if (h?.includes('r')) {
          const possibleW = interaction.startCropW + deltaX;
          if (possibleW >= minSize) {
            newW = possibleW;
          }
        }
        if (h?.includes('t')) {
          const possibleY = interaction.startCropY + deltaY;
          if (possibleY >= minSize) {
            newY = interaction.startCropY + deltaY;
            newH = interaction.startCropH - deltaY;
          }
        }
        if (h?.includes('b')) {
          const possibleH = interaction.startCropH + deltaY;
          if (possibleH >= minSize) {
            newH = possibleH;
          }
        }

        newX = Math.max(0, Math.min(pageSize.width, newX));
        newY = Math.max(0, Math.min(pageSize.height, newY));
        newW = Math.max(minSize, Math.min(pageSize.width - newX, newW));
        newH = Math.max(minSize, Math.min(pageSize.height - newY, newH));

        setCropBox({ x: newX, y: newY, width: newW, height: newH });
      }
    };

    const handleMouseUpGlobal = () => {
      setInteraction(null);
    };

    window.addEventListener('mousemove', handleMouseMoveGlobal);
    window.addEventListener('mouseup', handleMouseUpGlobal);
    return () => {
      window.removeEventListener('mousemove', handleMouseMoveGlobal);
      window.removeEventListener('mouseup', handleMouseUpGlobal);
    };
  }, [interaction, pageSize]);

  const startMove = (e: React.MouseEvent) => {
    if (!cropBox) return;
    e.stopPropagation();
    e.preventDefault();
    setInteraction({
      type: 'move',
      startX: e.clientX,
      startY: e.clientY,
      startCropX: cropBox.x,
      startCropY: cropBox.y,
      startCropW: cropBox.width,
      startCropH: cropBox.height
    });
  };

  const startResize = (e: React.MouseEvent, handle: string) => {
    if (!cropBox) return;
    e.stopPropagation();
    e.preventDefault();
    setInteraction({
      type: 'resize',
      handle,
      startX: e.clientX,
      startY: e.clientY,
      startCropX: cropBox.x,
      startCropY: cropBox.y,
      startCropW: cropBox.width,
      startCropH: cropBox.height
    });
  };

  const handleApplyCrop = async () => {
    if (!file || !cropBox || !pageSize) return;
    setIsProcessing(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('x0', String(cropBox.x));
      formData.append('y0', String(cropBox.y));
      formData.append('x1', String(cropBox.x + cropBox.width));
      formData.append('y1', String(cropBox.y + cropBox.height));
      formData.append('ref_width', String(pageSize.width));
      formData.append('ref_height', String(pageSize.height));
      formData.append('pages', cropMode === 'all' ? 'all' : pageRange);

      const res = await axios.post('/api/pdf/crop', formData, {
        responseType: 'blob',
        timeout: 300_000,
      });

      setCroppedBlob(res.data);
      setDone(true);

      const url = URL.createObjectURL(res.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = file.name.replace(/\.pdf$/i, '_cropped.pdf');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      console.error(err);
      alert('Failed to crop PDF document. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const resetAll = () => {
    setFile(null);
    setFileUrl(null);
    setCropBox(null);
    setPageSize(null);
    setDone(false);
    setCroppedBlob(null);
    setCropMode('all');
    setPageRange('');
    setNumPages(null);
  };

  // Convert PDF point coordinate box dimensions to scaled CSS pixels
  let renderCoords = { left: 0, top: 0, width: 0, height: 0, overlayW: 0, overlayH: 0 };
  if (pageSize && cropBox && overlayRef.current) {
    const rect = overlayRef.current.getBoundingClientRect();
    const scaleX = rect.width / pageSize.width;
    const scaleY = rect.height / pageSize.height;
    renderCoords = {
      left: cropBox.x * scaleX,
      top: cropBox.y * scaleY,
      width: cropBox.width * scaleX,
      height: cropBox.height * scaleY,
      overlayW: rect.width,
      overlayH: rect.height
    };
  }

  return (
    <div className="flex-grow flex flex-col bg-[#f8fafc] min-h-screen">
      <SEO 
        title="Crop PDF Online - Select Crop Margins Free" 
        description="Crop margins of PDF documents online for free. Adjust crop margins visually on first page, select bounding area, and crop all pages instantly."
        canonical="/crop-pdf"
        keywords="crop pdf, pdf crop tool, trim pdf margins, crop pdf pages online, free pdf cropper"
      />

      

      {!file ? (
        <main className="flex-grow flex flex-col items-center justify-center p-6">
          <div className="max-w-2xl w-full text-center">
            <h1 className="text-3xl md:text-5xl font-bold text-slate-900 mb-4 tracking-tight flex items-center justify-center gap-3">
              <Crop className="w-8 h-8 md:w-12 md:h-12 text-blue-600" />
              Crop PDF
            </h1>
            <p className="text-lg text-slate-500 mb-10 max-w-lg mx-auto">
              Trim the margins of your PDF pages visually. Specify a bounding box area and crop all pages instantly.
            </p>
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`w-full h-[380px] border-2 border-dashed rounded-3xl flex flex-col items-center justify-center transition-all duration-300 bg-white cursor-pointer ${
                isDragging ? 'border-blue-500 bg-blue-50/50 shadow-inner' : 'border-slate-300 hover:border-slate-400 hover:shadow-md'
              }`}
            >
              <UploadCloud className={`w-20 h-20 mb-6 ${isDragging ? 'text-blue-500' : 'text-slate-355'}`} />
              <button className="bg-blue-600 hover:bg-blue-700 text-white text-lg font-bold py-4 px-10 rounded-2xl shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all">
                Select PDF file
              </button>
              <input type="file" ref={fileInputRef} onChange={handleFileSelect} accept="application/pdf" className="hidden" />
            </div>
          </div>
        </main>
      ) : done ? (
        <main className="flex-grow flex flex-col items-center justify-center p-6">
          <div className="w-full max-w-xl bg-white rounded-3xl border border-slate-200 shadow-xl p-8 flex flex-col items-center text-center">
            <CheckCircle2 className="w-20 h-20 text-emerald-500 mb-6" />
            <h2 className="text-2xl font-extrabold text-slate-900 mb-3">Cropping Completed!</h2>
            <p className="text-slate-500 mb-8 leading-relaxed">
              Your cropped PDF document has been successfully processed and downloaded. Selected pages have been trimmed.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 w-full">
              <button
                onClick={() => croppedBlob && triggerDownload(croppedBlob, file.name.replace(/\.pdf$/i, '_cropped.pdf'))}
                className="flex-grow py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-all shadow-md"
              >
                <Download className="w-5 h-5" /> Download PDF
              </button>
              <button
                onClick={resetAll}
                className="py-3.5 px-6 border border-slate-200 hover:bg-slate-55 text-slate-700 font-bold rounded-xl flex items-center justify-center gap-2 transition-all"
              >
                <RefreshCw className="w-4 h-4" /> Crop New Document
              </button>
            </div>
          </div>
        </main>
      ) : (
        <div className="flex-grow flex flex-col lg:flex-row overflow-hidden relative">
          
          {/* Workspace */}
          <main className="flex-grow bg-slate-200 overflow-auto flex flex-col items-center p-6 h-[calc(100vh-76px)]">
            <div className="flex items-center gap-4 bg-white rounded-2xl shadow-sm border border-slate-200 px-4 py-2.5 mb-6 z-10 sticky top-0">
              <button 
                onClick={() => setScale(s => Math.max(0.6, s - 0.15))}
                className="p-1 text-slate-500 hover:text-blue-600 rounded"
              >
                <ZoomOut className="w-5 h-5" />
              </button>
              <span className="text-sm font-bold text-slate-700 w-12 text-center">{Math.round(scale * 100)}%</span>
              <button 
                onClick={() => setScale(s => Math.min(2.0, s + 0.15))}
                className="p-1 text-slate-500 hover:text-blue-600 rounded"
              >
                <ZoomIn className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col gap-8 pb-20 select-none">
              <Document
                file={fileUrl}
                onLoadSuccess={({ numPages }) => setNumPages(numPages)}
                loading={
                  <div className="w-[600px] h-[800px] flex justify-center items-center bg-white rounded-2xl border border-slate-200 shadow">
                    <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
                  </div>
                }
              >
                <div 
                  className="flex flex-col gap-6"
                  style={{ transform: `scale(${scale})`, transformOrigin: 'top center' }}
                >
                  {/* Page 1 with the Interactive Crop Box Overlay */}
                  <div className="relative bg-white shadow-lg border border-slate-200 rounded-xl overflow-hidden">
                    <Page
                      pageNumber={1}
                      renderTextLayer={false}
                      renderAnnotationLayer={false}
                      onLoadSuccess={(pageProxy) => {
                        const nativeW = pageProxy.width;
                        const nativeH = pageProxy.height;
                        setPageSize({ width: nativeW, height: nativeH });
                        
                        // Initialize Crop Box if not already initialized
                        if (!cropBox) {
                          setCropBox({
                            x: nativeW * 0.1,
                            y: nativeH * 0.1,
                            width: nativeW * 0.8,
                            height: nativeH * 0.8
                          });
                        }
                      }}
                    />

                    {/* Interactive Crop overlay */}
                    {pageSize && cropBox && (
                      <div
                        ref={overlayRef}
                        className="absolute inset-0 z-30"
                      >
                        {/* Darkened Crop masks (outside of Crop Box) */}
                        <div 
                          className="absolute bg-black/55 pointer-events-none"
                          style={{ top: 0, left: 0, right: 0, height: renderCoords.top }}
                        />
                        <div 
                          className="absolute bg-black/55 pointer-events-none"
                          style={{ top: renderCoords.top + renderCoords.height, left: 0, right: 0, bottom: 0 }}
                        />
                        <div 
                          className="absolute bg-black/55 pointer-events-none"
                          style={{ top: renderCoords.top, bottom: renderCoords.overlayH - (renderCoords.top + renderCoords.height), left: 0, width: renderCoords.left }}
                        />
                        <div 
                          className="absolute bg-black/55 pointer-events-none"
                          style={{ top: renderCoords.top, bottom: renderCoords.overlayH - (renderCoords.top + renderCoords.height), left: renderCoords.left + renderCoords.width, right: 0 }}
                        />

                        {/* Resizable / Draggable Crop Box */}
                        <div
                          onMouseDown={startMove}
                          className="absolute border border-blue-500 bg-transparent z-40 cursor-move ring-2 ring-blue-500/20"
                          style={{
                            left: renderCoords.left,
                            top: renderCoords.top,
                            width: renderCoords.width,
                            height: renderCoords.height,
                          }}
                        >
                          {/* Crop Gridlines for premium feel */}
                          <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-30 pointer-events-none">
                            <div className="border-r border-b border-white" />
                            <div className="border-r border-b border-white" />
                            <div className="border-b border-white" />
                            <div className="border-r border-b border-white" />
                            <div className="border-r border-b border-white" />
                            <div className="border-b border-white" />
                            <div className="border-r border-white" />
                            <div className="border-r border-white" />
                            <div />
                          </div>

                          {/* Handles (Corners) */}
                          <div
                            onMouseDown={(e) => startResize(e, 'tl')}
                            className="absolute w-3.5 h-3.5 bg-white border-2 border-blue-600 rounded-full top-0 left-0 -translate-x-1/2 -translate-y-1/2 cursor-nwse-resize z-50 shadow-sm"
                          />
                          <div
                            onMouseDown={(e) => startResize(e, 'tr')}
                            className="absolute w-3.5 h-3.5 bg-white border-2 border-blue-600 rounded-full top-0 right-0 translate-x-1/2 -translate-y-1/2 cursor-nesw-resize z-50 shadow-sm"
                          />
                          <div
                            onMouseDown={(e) => startResize(e, 'bl')}
                            className="absolute w-3.5 h-3.5 bg-white border-2 border-blue-600 rounded-full bottom-0 left-0 -translate-x-1/2 translate-y-1/2 cursor-nesw-resize z-50 shadow-sm"
                          />
                          <div
                            onMouseDown={(e) => startResize(e, 'br')}
                            className="absolute w-3.5 h-3.5 bg-white border-2 border-blue-600 rounded-full bottom-0 right-0 translate-x-1/2 translate-y-1/2 cursor-nwse-resize z-50 shadow-sm"
                          />

                          {/* Handles (Edges) */}
                          <div
                            onMouseDown={(e) => startResize(e, 't')}
                            className="absolute w-3 h-3 bg-white border-2 border-blue-600 rounded-full top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 cursor-ns-resize z-50 shadow-sm"
                          />
                          <div
                            onMouseDown={(e) => startResize(e, 'b')}
                            className="absolute w-3 h-3 bg-white border-2 border-blue-600 rounded-full bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 cursor-ns-resize z-50 shadow-sm"
                          />
                          <div
                            onMouseDown={(e) => startResize(e, 'l')}
                            className="absolute w-3 h-3 bg-white border-2 border-blue-600 rounded-full top-1/2 left-0 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize z-50 shadow-sm"
                          />
                          <div
                            onMouseDown={(e) => startResize(e, 'r')}
                            className="absolute w-3 h-3 bg-white border-2 border-blue-600 rounded-full top-1/2 right-0 translate-x-1/2 -translate-y-1/2 cursor-ew-resize z-50 shadow-sm"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Other pages stacked below Page 1 */}
                  {numPages && numPages > 1 && (
                    Array.from({ length: numPages - 1 }, (_, i) => i + 2).map((pageNum) => (
                      <div key={pageNum} className="relative bg-white shadow-lg border border-slate-200 rounded-xl overflow-hidden">
                        <Page
                          pageNumber={pageNum}
                          renderTextLayer={false}
                          renderAnnotationLayer={false}
                        />
                      </div>
                    ))
                  )}

                </div>
              </Document>
            </div>
          </main>

          {/* Sidebar */}
          <aside className="w-full lg:w-80 bg-white border-t lg:border-t-0 lg:border-l border-slate-200 p-6 flex flex-col shrink-0 h-[calc(100vh-76px)] z-40 overflow-y-auto">
            <h3 className="text-lg font-bold text-slate-900 mb-4">Crop Settings</h3>
            <p className="text-xs text-slate-500 mb-6 leading-relaxed">
              Drag and resize the crop box over the document preview to select the area to retain.
            </p>

            {/* Page selection controls */}
            <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 mb-5">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Crop Option</span>
              
              <div className="flex flex-col gap-2">
                <label className="flex items-center gap-2.5 cursor-pointer text-sm font-semibold text-slate-700">
                  <input
                    type="radio"
                    name="cropMode"
                    value="all"
                    checked={cropMode === 'all'}
                    onChange={() => setCropMode('all')}
                    className="w-4 h-4 text-blue-600 focus:ring-blue-500 border-slate-300"
                  />
                  Crop All Pages
                </label>

                <label className="flex items-center gap-2.5 cursor-pointer text-sm font-semibold text-slate-700">
                  <input
                    type="radio"
                    name="cropMode"
                    value="specific"
                    checked={cropMode === 'specific'}
                    onChange={() => setCropMode('specific')}
                    className="w-4 h-4 text-blue-600 focus:ring-blue-500 border-slate-300"
                  />
                  Crop Specific Pages
                </label>
              </div>

              {cropMode === 'specific' && (
                <div className="mt-2 flex flex-col gap-1.5 transition-all">
                  <span className="text-xs font-semibold text-slate-555">Page Range</span>
                  <input
                    type="text"
                    value={pageRange}
                    onChange={(e) => setPageRange(e.target.value)}
                    placeholder="e.g. 1, 3, 5-8"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-medium"
                  />
                  <p className="text-[10px] text-slate-400 leading-normal">
                    Enter comma-separated page numbers or ranges (e.g. "1, 3, 5-8"). Left pages will remain completely uncropped.
                  </p>
                </div>
              )}
            </div>

            {cropBox && pageSize && (
              <div className="flex flex-col gap-3 bg-slate-50 border border-slate-150 p-4 rounded-2xl mb-6">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Crop Boundaries (PDF pt)</span>
                <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
                  <div>
                    <span className="font-semibold text-slate-550">Width: </span>
                    {Math.round(cropBox.width)} pt
                  </div>
                  <div>
                    <span className="font-semibold text-slate-550">Height: </span>
                    {Math.round(cropBox.height)} pt
                  </div>
                  <div>
                    <span className="font-semibold text-slate-550">Left: </span>
                    {Math.round(cropBox.x)} pt
                  </div>
                  <div>
                    <span className="font-semibold text-slate-550">Top: </span>
                    {Math.round(cropBox.y)} pt
                  </div>
                </div>
              </div>
            )}

            <div className="mt-auto border-t border-slate-100 pt-4 flex flex-col gap-3">
              <button
                disabled={isProcessing || !cropBox || (cropMode === 'specific' && !pageRange.trim())}
                onClick={handleApplyCrop}
                className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-350 text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-md shadow-blue-500/10 hover:shadow-lg"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Cropping PDF...
                  </>
                ) : (
                  <>
                    <Crop className="w-4 h-4" />
                    Crop PDF
                  </>
                )}
              </button>
              <button
                onClick={resetAll}
                className="w-full py-2.5 border border-slate-200 hover:bg-slate-55 text-slate-650 rounded-xl font-semibold text-sm transition-all"
              >
                Choose Different File
              </button>
            </div>
          </aside>

        </div>
      )}
    </div>
  );
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  // document.body.appendChild(a); window.dispatchEvent(new CustomEvent('showDownloadReady', { detail: { url: a.href, filename: a.download } }));
  // URL revocation handled by modal // a.remove();
}
