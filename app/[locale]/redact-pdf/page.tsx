"use client";

import React, { useState, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import axios from 'axios';
import { UploadCloud, File, ArrowLeft, EyeOff, CheckCircle2, Download, RefreshCw, Trash2, ZoomIn, ZoomOut, Loader2 } from 'lucide-react';
import { Document, Page, pdfjs } from 'react-pdf';
import SEO from '@/components/SEO';

import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

// Set up pdfjs worker
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface Redaction {
  id: string;
  pageIndex: number; // 0-indexed
  x: number; // PDF points
  y: number; // PDF points
  width: number; // PDF points
  height: number; // PDF points
}

interface PageSize {
  width: number;
  height: number;
}

export default function RedactPdfPage() {
  const [file, setFile] = useState<File | null>(null);
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [numPages, setNumPages] = useState<number | null>(null);
  
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [scale, setScale] = useState(1.1);
  const [done, setDone] = useState(false);
  const [redactedBlob, setRedactedBlob] = useState<Blob | null>(null);

  // Redaction boxes
  const [redactions, setRedactions] = useState<Redaction[]>([]);
  const [pageSizes, setPageSizes] = useState<Record<number, PageSize>>({}); // pageIndex -> PageSize
  const [activeRedactionId, setActiveRedactionId] = useState<string | null>(null);
  const [redactionMode, setRedactionMode] = useState<'freehand' | 'text'>('freehand');

  interface InteractionState {
    type: 'move' | 'resize';
    redactionId: string;
    handle?: string;
    startX: number;
    startY: number;
    startRedactionX: number;
    startRedactionY: number;
    startRedactionW: number;
    startRedactionH: number;
    pageIndex: number;
  }
  const [interaction, setInteraction] = useState<InteractionState | null>(null);

  // Drawing state
  const [drawingPageIdx, setDrawingPageIdx] = useState<number | null>(null);
  const [drawStart, setDrawStart] = useState<{ x: number; y: number } | null>(null);
  const [drawCurrent, setDrawCurrent] = useState<{ x: number; y: number } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const drawingOverlayRefs = useRef<Record<number, HTMLDivElement | null>>({});

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setFileUrl(url);
    setRedactions([]);
    setPageSizes({});
    setDone(false);
    setRedactedBlob(null);
    setActiveRedactionId(null);
    setRedactionMode('freehand');
    setInteraction(null);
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

  // Click & Drag Handlers for drawing redaction boxes on PDF Page Overlays
  const handleMouseDown = (pageIdx: number, e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setDrawingPageIdx(pageIdx);
    setDrawStart({ x, y });
    setDrawCurrent({ x, y });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (drawingPageIdx === null || !drawStart) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
    setDrawCurrent({ x, y });
  };

  const handleMouseUp = (pageIdx: number, e: React.MouseEvent<HTMLDivElement>) => {
    if (drawingPageIdx !== pageIdx || !drawStart || !drawCurrent) {
      cleanupDrawing();
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const pageNativeSize = pageSizes[pageIdx];

    if (!pageNativeSize) {
      cleanupDrawing();
      return;
    }

    const x_render = Math.min(drawStart.x, drawCurrent.x);
    const y_render = Math.min(drawStart.y, drawCurrent.y);
    const w_render = Math.abs(drawStart.x - drawCurrent.x);
    const h_render = Math.abs(drawStart.y - drawCurrent.y);

    // Minimum size filter to prevent accidental clicks
    if (w_render > 4 && h_render > 4) {
      // Map screen coordinates (0 to rendered width) to PDF native point coordinates (0 to native width)
      const scaleX = pageNativeSize.width / rect.width;
      const scaleY = pageNativeSize.height / rect.height;

      const newRedaction: Redaction = {
        id: Math.random().toString(36).substr(2, 9),
        pageIndex: pageIdx,
        x: x_render * scaleX,
        y: y_render * scaleY,
        width: w_render * scaleX,
        height: h_render * scaleY,
      };

      setRedactions(prev => [...prev, newRedaction]);
    }

    cleanupDrawing();
  };

  const cleanupDrawing = () => {
    setDrawingPageIdx(null);
    setDrawStart(null);
    setDrawCurrent(null);
  };

  const startResize = (e: React.MouseEvent, red: Redaction, handle: string) => {
    e.stopPropagation();
    e.preventDefault();
    setInteraction({
      type: 'resize',
      redactionId: red.id,
      handle,
      startX: e.clientX,
      startY: e.clientY,
      startRedactionX: red.x,
      startRedactionY: red.y,
      startRedactionW: red.width,
      startRedactionH: red.height,
      pageIndex: red.pageIndex
    });
  };

  const startMove = (e: React.MouseEvent, red: Redaction) => {
    e.stopPropagation();
    e.preventDefault();
    setActiveRedactionId(red.id);
    setInteraction({
      type: 'move',
      redactionId: red.id,
      startX: e.clientX,
      startY: e.clientY,
      startRedactionX: red.x,
      startRedactionY: red.y,
      startRedactionW: red.width,
      startRedactionH: red.height,
      pageIndex: red.pageIndex
    });
  };

  const handleTextLayerMouseUp = (pageIdx: number) => {
    if (redactionMode !== 'text') return;

    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) return;

    const range = selection.getRangeAt(0);
    const rects = range.getClientRects();
    if (rects.length === 0) return;

    const pageNativeSize = pageSizes[pageIdx];
    const container = drawingOverlayRefs.current[pageIdx];
    if (!pageNativeSize || !container) return;

    const pageRect = container.getBoundingClientRect();
    const scaleX = pageNativeSize.width / pageRect.width;
    const scaleY = pageNativeSize.height / pageRect.height;

    const newRedactions: Redaction[] = [];

    for (let i = 0; i < rects.length; i++) {
      const r = rects[i];
      
      const x_screen = r.left - pageRect.left;
      const y_screen = r.top - pageRect.top;
      const w_screen = r.width;
      const h_screen = r.height;

      if (w_screen > 2 && h_screen > 2) {
        newRedactions.push({
          id: Math.random().toString(36).substr(2, 9),
          pageIndex: pageIdx,
          x: x_screen * scaleX,
          y: y_screen * scaleY,
          width: w_screen * scaleX,
          height: h_screen * scaleY,
        });
      }
    }

    if (newRedactions.length > 0) {
      setRedactions(prev => [...prev, ...newRedactions]);
    }

    selection.removeAllRanges();
  };

  useEffect(() => {
    if (!interaction) return;

    const handleMouseMoveGlobal = (e: MouseEvent) => {
      const red = redactions.find(r => r.id === interaction.redactionId);
      if (!red) return;

      const size = pageSizes[interaction.pageIndex];
      const container = drawingOverlayRefs.current[interaction.pageIndex];
      if (!container || !size) return;

      const rect = container.getBoundingClientRect();
      const scaleX = size.width / rect.width;
      const scaleY = size.height / rect.height;

      const deltaX = (e.clientX - interaction.startX) * scaleX;
      const deltaY = (e.clientY - interaction.startY) * scaleY;

      setRedactions(prev => prev.map(r => {
        if (r.id !== interaction.redactionId) return r;

        if (interaction.type === 'move') {
          const newX = Math.max(0, Math.min(size.width - r.width, interaction.startRedactionX + deltaX));
          const newY = Math.max(0, Math.min(size.height - r.height, interaction.startRedactionY + deltaY));
          return { ...r, x: newX, y: newY };
        } else {
          let newX = r.x;
          let newY = r.y;
          let newW = r.width;
          let newH = r.height;

          const h = interaction.handle;
          const minSize = 10;

          if (h?.includes('l')) {
            const possibleW = interaction.startRedactionW - deltaX;
            if (possibleW >= minSize) {
              newX = interaction.startRedactionX + deltaX;
              newW = possibleW;
            }
          }
          if (h?.includes('r')) {
            const possibleW = interaction.startRedactionW + deltaX;
            if (possibleW >= minSize) {
              newW = possibleW;
            }
          }
          if (h?.includes('t')) {
            const possibleY = interaction.startRedactionY + deltaY;
            if (possibleY >= minSize) {
              newY = interaction.startRedactionY + deltaY;
              newH = interaction.startRedactionH - deltaY;
            }
          }
          if (h?.includes('b')) {
            const possibleH = interaction.startRedactionH + deltaY;
            if (possibleH >= minSize) {
              newH = possibleH;
            }
          }

          newX = Math.max(0, Math.min(size.width, newX));
          newY = Math.max(0, Math.min(size.height, newY));
          newW = Math.max(minSize, Math.min(size.width - newX, newW));
          newH = Math.max(minSize, Math.min(size.height - newY, newH));

          return { ...r, x: newX, y: newY, width: newW, height: newH };
        }
      }));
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
  }, [interaction, redactions, pageSizes]);

  const deleteRedaction = (id: string) => {
    setRedactions(prev => prev.filter(r => r.id !== id));
  };

  const handleApplyRedactions = async () => {
    if (!file || redactions.length === 0) return;
    setIsProcessing(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      // Map and strip client IDs for clean JSON
      const cleanAnnots = redactions.map(({ pageIndex, x, y, width, height }) => ({
        pageIndex,
        x,
        y,
        width,
        height
      }));
      formData.append('annotations', JSON.stringify(cleanAnnots));

      const res = await axios.post('/api/pdf/redact', formData, {
        responseType: 'blob',
        timeout: 300_000, // 5 minutes
      });

      setRedactedBlob(res.data);
      setDone(true);

      // Trigger download
      const url = URL.createObjectURL(res.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = file.name.replace(/\.pdf$/i, '_redacted.pdf');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      console.error(err);
      alert('Failed to apply redactions. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const resetAll = () => {
    setFile(null);
    setFileUrl(null);
    setRedactions([]);
    setPageSizes({});
    setDone(false);
    setRedactedBlob(null);
    setActiveRedactionId(null);
    setRedactionMode('freehand');
    setInteraction(null);
  };

  return (
    <div className="flex-grow flex flex-col bg-[#f8fafc] min-h-screen">
      <SEO 
        title="Redact PDF Online - Securely Black Out PDF Text" 
        description="Permanently redact and black out sensitive data, text, and numbers from PDF files. Fully secure, compliant, and permanent redaction."
        canonical="/redact-pdf"
        keywords="redact pdf, blackout pdf, censor pdf text, delete pdf text permanently, secure pdf redact"
      />

      

      {!file ? (
        <main className="flex-grow flex flex-col items-center justify-center p-6">
          <div className="max-w-2xl w-full text-center">
            <h1 className="text-3xl md:text-5xl font-bold text-slate-900 mb-4 tracking-tight flex items-center justify-center gap-3">
              <EyeOff className="w-8 h-8 md:w-12 md:h-12 text-blue-600" />
              Redact PDF
            </h1>
            <p className="text-lg text-slate-500 mb-10 max-w-lg mx-auto">
              Black out sensitive details like names, social security numbers, or addresses permanently. Our server scrubs the underlying data securely.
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
              <UploadCloud className={`w-20 h-20 mb-6 ${isDragging ? 'text-blue-500' : 'text-slate-350'}`} />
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
            <h2 className="text-2xl font-extrabold text-slate-900 mb-3">Redaction Completed!</h2>
            <p className="text-slate-500 mb-8 leading-relaxed">
              Your redacted PDF has been successfully scrubbed and downloaded. The underlying text has been permanently blacked out and removed.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 w-full">
              <button
                onClick={() => redactedBlob && triggerDownload(redactedBlob, file.name.replace(/\.pdf$/i, '_redacted.pdf'))}
                className="flex-grow py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-all shadow-md"
              >
                <Download className="w-5 h-5" /> Download PDF
              </button>
              <button
                onClick={resetAll}
                className="py-3.5 px-6 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-xl flex items-center justify-center gap-2 transition-all"
              >
                <RefreshCw className="w-4 h-4" /> Redact New Document
              </button>
            </div>
          </div>
        </main>
      ) : (
        <div className="flex-grow flex flex-col lg:flex-row overflow-hidden relative">
          
          {/* Workspace (PDF Viewer) */}
          <main 
            onClick={() => setActiveRedactionId(null)}
            className="flex-grow bg-slate-200 overflow-auto flex flex-col items-center p-6 h-[calc(100vh-76px)]"
          >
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
                {Array.from(new Array(numPages ?? 0), (_, index) => (
                  <div 
                    key={index} 
                    className="relative bg-white shadow-lg border border-slate-200 rounded-xl overflow-hidden"
                    style={{ transform: `scale(${scale})`, transformOrigin: 'top center', marginBottom: `${(scale - 1.0) * 800 + 32}px` }}
                  >
                    <Page
                      pageNumber={index + 1}
                      renderTextLayer={true}
                      renderAnnotationLayer={false}
                      onLoadSuccess={(pageProxy) => {
                        setPageSizes(prev => ({
                          ...prev,
                          [index]: { width: pageProxy.width, height: pageProxy.height }
                        }));
                      }}
                    />

                    {/* Transparent Click & Drag Drawing Overlay */}
                    {pageSizes[index] && (
                      <div
                        ref={el => { drawingOverlayRefs.current[index] = el; }}
                        onMouseDown={(e) => redactionMode === 'freehand' && handleMouseDown(index, e)}
                        onMouseMove={redactionMode === 'freehand' ? handleMouseMove : undefined}
                        onMouseUp={(e) => redactionMode === 'freehand' ? handleMouseUp(index, e) : handleTextLayerMouseUp(index)}
                        className={`absolute inset-0 z-30 select-none ${
                          redactionMode === 'freehand' ? 'cursor-crosshair pointer-events-auto' : 'pointer-events-none'
                        }`}
                      >
                        {/* Render active dragging selection preview */}
                        {drawingPageIdx === index && drawStart && drawCurrent && (
                          <div 
                            className="absolute border border-red-500 bg-black/40 pointer-events-none"
                            style={{
                              left: Math.min(drawStart.x, drawCurrent.x),
                              top: Math.min(drawStart.y, drawCurrent.y),
                              width: Math.abs(drawStart.x - drawCurrent.x),
                              height: Math.abs(drawStart.y - drawCurrent.y),
                            }}
                          />
                        )}

                        {/* Render established redact boxes */}
                        {redactions
                          .filter(r => r.pageIndex === index)
                          .map(red => {
                            const size = pageSizes[index];
                            const container = drawingOverlayRefs.current[index];
                            if (!container || !size) return null;

                            // Scale native PDF point coordinates to screen pixels
                            const rect = container.getBoundingClientRect();
                            const scaleX = rect.width / size.width;
                            const scaleY = rect.height / size.height;

                            const isActive = activeRedactionId === red.id;

                            return (
                              <div
                                key={red.id}
                                onMouseDown={(e) => startMove(e, red)}
                                onClick={(e) => e.stopPropagation()}
                                className={`absolute bg-black/90 flex items-center justify-center pointer-events-auto transition-shadow ${
                                  isActive 
                                    ? 'ring-2 ring-blue-500 z-50 cursor-move shadow-lg shadow-blue-500/20' 
                                    : 'border border-red-600/40 z-40 hover:border-red-500 cursor-pointer'
                                }`}
                                style={{
                                  left: red.x * scaleX,
                                  top: red.y * scaleY,
                                  width: red.width * scaleX,
                                  height: red.height * scaleY,
                                }}
                              >
                                <button
                                  onMouseDown={(e) => e.stopPropagation()}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    deleteRedaction(red.id);
                                    if (isActive) setActiveRedactionId(null);
                                  }}
                                  className={`bg-red-600 text-white rounded p-1 hover:scale-110 active:scale-95 transition-all shadow ${
                                    isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                                  }`}
                                  title="Delete Redaction"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>

                                {/* Resize Handles */}
                                {isActive && (
                                  <>
                                    {/* Corners */}
                                    <div
                                      onMouseDown={(e) => startResize(e, red, 'tl')}
                                      className="absolute w-2.5 h-2.5 bg-white border-2 border-blue-500 rounded-full top-0 left-0 -translate-x-1/2 -translate-y-1/2 cursor-nwse-resize z-50 shadow-sm"
                                    />
                                    <div
                                      onMouseDown={(e) => startResize(e, red, 'tr')}
                                      className="absolute w-2.5 h-2.5 bg-white border-2 border-blue-500 rounded-full top-0 right-0 translate-x-1/2 -translate-y-1/2 cursor-nesw-resize z-50 shadow-sm"
                                    />
                                    <div
                                      onMouseDown={(e) => startResize(e, red, 'bl')}
                                      className="absolute w-2.5 h-2.5 bg-white border-2 border-blue-500 rounded-full bottom-0 left-0 -translate-x-1/2 translate-y-1/2 cursor-nesw-resize z-50 shadow-sm"
                                    />
                                    <div
                                      onMouseDown={(e) => startResize(e, red, 'br')}
                                      className="absolute w-2.5 h-2.5 bg-white border-2 border-blue-500 rounded-full bottom-0 right-0 translate-x-1/2 translate-y-1/2 cursor-nwse-resize z-50 shadow-sm"
                                    />
                                    {/* Edges */}
                                    <div
                                      onMouseDown={(e) => startResize(e, red, 't')}
                                      className="absolute w-2.5 h-2.5 bg-white border-2 border-blue-500 rounded-full top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 cursor-ns-resize z-50 shadow-sm"
                                    />
                                    <div
                                      onMouseDown={(e) => startResize(e, red, 'b')}
                                      className="absolute w-2.5 h-2.5 bg-white border-2 border-blue-500 rounded-full bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 cursor-ns-resize z-50 shadow-sm"
                                    />
                                    <div
                                      onMouseDown={(e) => startResize(e, red, 'l')}
                                      className="absolute w-2.5 h-2.5 bg-white border-2 border-blue-500 rounded-full top-1/2 left-0 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize z-50 shadow-sm"
                                    />
                                    <div
                                      onMouseDown={(e) => startResize(e, red, 'r')}
                                      className="absolute w-2.5 h-2.5 bg-white border-2 border-blue-500 rounded-full top-1/2 right-0 translate-x-1/2 -translate-y-1/2 cursor-ew-resize z-50 shadow-sm"
                                    />
                                  </>
                                )}
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </div>
                ))}
              </Document>
            </div>
          </main>

          {/* Sidebar panel */}
          <aside className="w-full lg:w-80 bg-white border-t lg:border-t-0 lg:border-l border-slate-200 p-6 flex flex-col shrink-0 h-[calc(100vh-76px)] z-40">
            <h3 className="text-lg font-bold text-slate-900 mb-4">Redaction Panel</h3>
            
            {/* Mode selection */}
            <div className="flex flex-col gap-2 mb-4">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Redaction Mode</span>
              <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setRedactionMode('freehand');
                    setActiveRedactionId(null);
                  }}
                  className={`py-2 text-xs font-bold rounded-lg transition-all ${
                    redactionMode === 'freehand'
                      ? 'bg-white text-blue-600 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Freehand
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRedactionMode('text');
                    setActiveRedactionId(null);
                  }}
                  className={`py-2 text-xs font-bold rounded-lg transition-all ${
                    redactionMode === 'text'
                      ? 'bg-white text-blue-600 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Text Selection
                </button>
              </div>
            </div>

            <p className="text-xs text-slate-500 mb-6 leading-relaxed">
              {redactionMode === 'freehand' 
                ? 'Click and drag anywhere on the PDF pages to manually blackout details.' 
                : 'Highlight / select text directly on the document pages to automatically blackout names, numbers, or emails.'}
            </p>

            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Redactions List ({redactions.length})</h4>
            <div className="flex-grow overflow-y-auto mb-6 pr-1">
              {redactions.length === 0 ? (
                <div className="text-center py-10 border border-dashed border-slate-200 rounded-xl text-slate-400 text-xs">
                  No areas selected for redaction yet.
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {redactions.map((red, idx) => {
                    const isActive = activeRedactionId === red.id;
                    return (
                      <div 
                        key={red.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveRedactionId(red.id);
                        }}
                        className={`flex items-center justify-between p-3 border rounded-xl transition-all cursor-pointer ${
                          isActive 
                            ? 'bg-blue-50/40 border-blue-200 ring-1 ring-blue-100 shadow-sm' 
                            : 'bg-slate-50 border-slate-150 hover:bg-slate-100/50'
                        }`}
                      >
                        <div className="text-xs text-slate-650">
                          <p className="font-semibold text-slate-800">Censor Area {idx + 1}</p>
                          <p className="mt-0.5 text-slate-400">Page {red.pageIndex + 1} • W: {Math.round(red.width)}pt • H: {Math.round(red.height)}pt</p>
                        </div>
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteRedaction(red.id);
                            if (isActive) setActiveRedactionId(null);
                          }}
                          className="p-1.5 text-slate-400 hover:text-red-650 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="border-t border-slate-100 pt-4 flex flex-col gap-3">
              <button
                disabled={redactions.length === 0 || isProcessing}
                onClick={handleApplyRedactions}
                className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-350 text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-md shadow-blue-500/10"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Applying Redactions...
                  </>
                ) : (
                  <>
                    <EyeOff className="w-4 h-4" />
                    Apply Redactions ({redactions.length})
                  </>
                )}
              </button>
              <button
                onClick={resetAll}
                className="w-full py-2.5 border border-slate-200 hover:bg-slate-55 text-slate-600 rounded-xl font-semibold text-sm transition-all"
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
