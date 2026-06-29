"use client";

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { PenTool, CheckCircle2, UserCheck, ShieldCheck, Mail, ArrowLeft, RefreshCw, ZoomIn, ZoomOut, Loader2, ArrowRight } from 'lucide-react';
import { Document, Page, pdfjs } from 'react-pdf';
import SEO from '@/components/SEO';

import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

export default function RecipientSignPage() {
  const [numPages, setNumPages] = useState<number | null>(null);
  const [scale, setScale] = useState(1.0);
  const [pageSizes, setPageSizes] = useState<Record<number, { width: number; height: number }>>({});
  
  // Signature creation states
  const [showModal, setShowModal] = useState(false);
  const [modalTarget, setModalTarget] = useState<'signature' | 'initials'>('signature');
  const [fullName, setFullName] = useState('');
  const [initials, setInitials] = useState('');
  const [sigActiveTab, setSigActiveTab] = useState<'type' | 'draw' | 'upload'>('type');
  const [sigFont, setSigFont] = useState('Great Vibes');
  const [sigColor, setSigColor] = useState('#0000ff'); // Recipient defaults to blue ink
  const [signatureImage, setSignatureImage] = useState<string | null>(null);
  const [initialsImage, setInitialsImage] = useState<string | null>(null);

  // Placed fields state (recipient placements)
  const [placedFields, setPlacedFields] = useState<Array<{
    id: string;
    type: 'signature' | 'initials';
    x: number;
    y: number;
    w: number;
    h: number;
    pageIdx: number;
    dataUrl: string;
  }>>([]);

  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  const [isFinishing, setIsFinishing] = useState(false);
  const [done, setDone] = useState(false);

  const canvasDrawRef = useRef<HTMLCanvasElement>(null);
  const [isDrawingSignature, setIsDrawingSignature] = useState(false);

  // Load a demo PDF automatically for test convenience
  const demoPdfUrl = "https://raw.githubusercontent.com/mozilla/pdf.js/ba2edeae/web/compressed.tracemonkey-pldi-09.pdf";

  // Drawing pad handlers
  const startDrawingSignature = (e: any) => {
    const canvas = canvasDrawRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.strokeStyle = sigColor;
    
    const rect = canvas.getBoundingClientRect();
    let x = 0, y = 0;
    if (e.touches && e.touches.length > 0) {
      x = e.touches[0].clientX - rect.left;
      y = e.touches[0].clientY - rect.top;
    } else {
      x = e.clientX - rect.left;
      y = e.clientY - rect.top;
    }
    
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawingSignature(true);
  };

  const drawSignatureMove = (e: any) => {
    if (!isDrawingSignature) return;
    const canvas = canvasDrawRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const rect = canvas.getBoundingClientRect();
    let x = 0, y = 0;
    if (e.touches && e.touches.length > 0) {
      x = e.touches[0].clientX - rect.left;
      y = e.touches[0].clientY - rect.top;
    } else {
      x = e.clientX - rect.left;
      y = e.clientY - rect.top;
    }
    
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawingSignatureFlow = () => {
    setIsDrawingSignature(false);
  };

  const generateTypedSignature = (text: string, fontName: string, color: string) => {
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 150;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = `italic 72px "${fontName}", cursive`;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);
    return canvas.toDataURL('image/png');
  };

  const handlePlaceField = (type: 'signature' | 'initials') => {
    const dataUrl = type === 'signature' ? signatureImage : initialsImage;
    if (!dataUrl) {
      setModalTarget(type);
      setShowModal(true);
      return;
    }

    const newField = {
      id: Math.random().toString(36).substr(2, 9),
      type,
      x: 100,
      y: 100,
      w: type === 'signature' ? 150 : 80,
      h: type === 'signature' ? 50 : 40,
      pageIdx: 0,
      dataUrl
    };

    setPlacedFields(prev => [...prev, newField]);
  };

  const handleFinish = () => {
    if (placedFields.length === 0) {
      alert("Please place your signature on the document before submitting.");
      return;
    }
    setIsFinishing(true);
    setTimeout(() => {
      setIsFinishing(false);
      setDone(true);
    }, 1800);
  };

  return (
    <div className="flex-grow flex flex-col bg-[#f8fafc] min-h-screen">
      <SEO 
        title="Sign Request Recipient Portal - NajahiPro" 
        description="Verify and e-sign signature requests securely."
        canonical="/sign-pdf/recipient"
      />

      

      {!done ? (
        <div className="flex-grow flex flex-col lg:flex-row overflow-hidden relative">
          
          {/* Main workspace */}
          <main className="flex-grow bg-slate-200 overflow-auto flex flex-col items-center p-6 h-[calc(100vh-62px)] select-none">
            {/* Sender Invite Banner */}
            <div className="w-full max-w-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-2xl p-4 mb-6 shadow-md flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider opacity-90">Signature Request</p>
                <p className="text-sm font-semibold mt-0.5">Jane Smith has invited you to e-sign this document.</p>
              </div>
              <div className="hidden sm:block text-xs bg-white/20 px-3 py-1.5 rounded-lg font-bold">
                1 Pending Signature
              </div>
            </div>

            <div className="flex items-center gap-4 bg-white rounded-2xl shadow-sm border border-slate-200 px-4 py-2 mb-6 z-10 sticky top-0">
              <button onClick={() => setScale(s => Math.max(0.6, s - 0.15))} className="p-1 text-slate-500 hover:text-blue-600 rounded"><ZoomOut className="w-5 h-5" /></button>
              <span className="text-sm font-bold text-slate-700 w-12 text-center">{Math.round(scale * 100)}%</span>
              <button onClick={() => setScale(s => Math.min(2.0, s + 0.15))} className="p-1 text-slate-500 hover:text-blue-600 rounded"><ZoomIn className="w-5 h-5" /></button>
            </div>

            <div className="flex flex-col gap-8 pb-20">
              <Document
                file={demoPdfUrl}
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
                      renderTextLayer={false}
                      renderAnnotationLayer={false}
                      onLoadSuccess={(pageProxy) => {
                        setPageSizes(prev => ({
                          ...prev,
                          [index]: { width: pageProxy.width, height: pageProxy.height }
                        }));
                      }}
                    />

                    {/* Draggable fields container overlay */}
                    {pageSizes[index] && (
                      <div className="absolute inset-0 z-30 pointer-events-auto">
                        {placedFields
                          .filter(f => f.pageIdx === index)
                          .map(field => (
                            <div
                              key={field.id}
                              className="absolute cursor-move border-2 border-dashed border-blue-500 bg-blue-50/20 group p-1 flex items-center justify-center select-none"
                              style={{
                                left: field.x,
                                top: field.y,
                                width: field.w,
                                height: field.h,
                              }}
                              onMouseDown={(e) => {
                                setActiveDragId(field.id);
                                const rect = e.currentTarget.getBoundingClientRect();
                                setDragOffset({
                                  x: e.clientX - rect.left,
                                  y: e.clientY - rect.top
                                });
                              }}
                              onMouseMove={(e) => {
                                if (activeDragId !== field.id) return;
                                const container = e.currentTarget.parentElement;
                                if (!container) return;
                                const parentRect = container.getBoundingClientRect();
                                
                                const newX = Math.max(0, Math.min(parentRect.width - field.w, e.clientX - parentRect.left - dragOffset.x));
                                const newY = Math.max(0, Math.min(parentRect.height - field.h, e.clientY - parentRect.top - dragOffset.y));

                                setPlacedFields(prev => prev.map(f => f.id === field.id ? { ...f, x: newX, y: newY } : f));
                              }}
                              onMouseUp={() => setActiveDragId(null)}
                            >
                              <img src={field.dataUrl} alt="Placed signature" className="max-w-full max-h-full object-contain pointer-events-none" />
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setPlacedFields(prev => prev.filter(f => f.id !== field.id));
                                }}
                                className="absolute -top-3.5 -right-3.5 opacity-0 group-hover:opacity-100 bg-red-600 text-white rounded-full p-1 shadow hover:scale-110 active:scale-95 transition-all text-[8px]"
                              >
                                ✕
                              </button>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                ))}
              </Document>
            </div>
          </main>

          {/* Sidebar */}
          <aside className="w-full lg:w-80 bg-white border-t lg:border-t-0 lg:border-l border-slate-200 p-6 flex flex-col shrink-0 h-[calc(100vh-62px)] z-45">
            <h3 className="text-lg font-bold text-slate-900 mb-2">Sign PDF</h3>
            <p className="text-xs text-slate-500 mb-6">
              Create your handwritten signature details, then place them on the document pages by clicking.
            </p>

            <div className="flex-grow flex flex-col gap-4">
              
              {/* Signature Field Option */}
              <div className="flex flex-col gap-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Required Field</span>
                {signatureImage ? (
                  <button
                    onClick={() => handlePlaceField('signature')}
                    className="w-full flex items-center justify-between p-3 border border-slate-200 hover:border-blue-500 rounded-xl transition-all text-left bg-slate-50 hover:bg-white group"
                  >
                    <div className="flex items-center gap-2">
                      <div className="p-2 bg-blue-50 text-blue-600 rounded-lg group-hover:bg-blue-600 group-hover:text-white transition-colors">
                        <PenTool className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-slate-400">SIGNATURE</p>
                        <img src={signatureImage} alt="Signature Preview" className="h-6 object-contain mt-0.5" />
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-blue-600 hover:underline px-2" onClick={(e) => { e.stopPropagation(); setModalTarget('signature'); setShowModal(true); }}>Edit</span>
                  </button>
                ) : (
                  <button
                    onClick={() => { setModalTarget('signature'); setShowModal(true); }}
                    className="w-full flex items-center gap-3 p-3.5 border-2 border-dashed border-slate-200 hover:border-blue-500 rounded-xl text-left transition-all bg-slate-50/50 hover:bg-white animate-pulse"
                  >
                    <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
                      <PenTool className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-800">Your Signature</p>
                      <p className="text-xs text-slate-400 font-medium">Click to create & place</p>
                    </div>
                  </button>
                )}
              </div>

              {/* Initials Field Option */}
              <div className="flex flex-col gap-2 mt-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Optional Field</span>
                {initialsImage ? (
                  <button
                    onClick={() => handlePlaceField('initials')}
                    className="w-full flex items-center justify-between p-3 border border-slate-200 hover:border-blue-500 rounded-xl transition-all text-left bg-slate-50 hover:bg-white group"
                  >
                    <div className="flex items-center gap-2">
                      <div className="p-2 bg-blue-50 text-blue-600 rounded-lg group-hover:bg-blue-600 group-hover:text-white transition-colors">
                        <span className="text-xs font-extrabold">AC</span>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-slate-400">INITIALS</p>
                        <img src={initialsImage} alt="Initials Preview" className="h-6 object-contain mt-0.5" />
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-blue-600 hover:underline px-2" onClick={(e) => { e.stopPropagation(); setModalTarget('initials'); setShowModal(true); }}>Edit</span>
                  </button>
                ) : (
                  <button
                    onClick={() => { setModalTarget('initials'); setShowModal(true); }}
                    className="w-full flex items-center gap-3 p-3 border border-slate-200 hover:border-blue-500 rounded-xl text-left transition-all bg-white"
                  >
                    <div className="p-2 bg-slate-50 text-slate-500 rounded-lg font-bold text-xs">AC</div>
                    <span className="text-xs font-bold text-slate-700">Initials</span>
                  </button>
                )}
              </div>

            </div>

            <div className="border-t border-slate-100 pt-6 flex flex-col gap-3">
              <button
                disabled={placedFields.length === 0 || isFinishing}
                onClick={handleFinish}
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-350 text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-md shadow-emerald-500/10"
              >
                {isFinishing ? (
                  <>Submitting Signature...</>
                ) : (
                  <>
                    <UserCheck className="w-4 h-4" />
                    Finish & Send Back
                  </>
                )}
              </button>
            </div>
          </aside>
          
        </div>
      ) : (
        <main className="flex-grow flex flex-col items-center justify-center p-6">
          <div className="w-full max-w-xl bg-white rounded-3xl border border-slate-200 shadow-xl p-8 flex flex-col items-center text-center">
            <CheckCircle2 className="w-20 h-20 text-emerald-500 mb-6 animate-bounce" />
            <h2 className="text-2xl font-extrabold text-slate-900 mb-3">Document Signed successfully!</h2>
            <p className="text-slate-550 mb-8 leading-relaxed text-sm md:text-base">
              Thank you! Your signed document has been submitted securely. A notification has been sent back to the sender (<span className="font-semibold text-slate-700">Jane Smith</span>).
            </p>

            <div className="w-full p-4 bg-slate-50 border border-slate-150 rounded-2xl flex items-center justify-center gap-2 text-xs font-semibold text-slate-655 mb-6">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              Secure transaction recorded in NajahiPro audits log.
            </div>

            <Link
              href="/sign-pdf"
              className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-2"
            >
              Close Portal <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </main>
      )}

      {/* Signature Setup Modal dialog */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[999] flex items-center justify-center p-4">
          <link href="https://fonts.googleapis.com/css2?family=Great+Vibes&family=Alex+Brush&family=Allura&family=Playball&display=swap" rel="stylesheet" />

          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden">
            
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <h3 className="text-xl font-bold text-slate-900">Set your {modalTarget} details</h3>
              <button 
                type="button"
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-semibold p-1.5 hover:bg-slate-100 rounded-lg transition-all"
              >
                ✕
              </button>
            </div>

            <div className="p-6 flex flex-col gap-6">
              
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-500">Full Name</label>
                  <input 
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Recipient Name"
                    className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-500">Initials</label>
                  <input 
                    type="text"
                    value={initials}
                    onChange={(e) => setInitials(e.target.value)}
                    placeholder="e.g. RN"
                    className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="flex border-b border-slate-150">
                <button
                  type="button"
                  onClick={() => setSigActiveTab('type')}
                  className={`px-4 py-2 text-xs font-bold transition-all border-b-2 ${sigActiveTab === 'type' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
                >
                  ✍️ Keyboard
                </button>
                <button
                  type="button"
                  onClick={() => setSigActiveTab('draw')}
                  className={`px-4 py-2 text-xs font-bold transition-all border-b-2 ${sigActiveTab === 'draw' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
                >
                  🎨 Draw
                </button>
                <button
                  type="button"
                  onClick={() => setSigActiveTab('upload')}
                  className={`px-4 py-2 text-xs font-bold transition-all border-b-2 ${sigActiveTab === 'upload' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
                >
                  📤 Upload
                </button>
              </div>

              <div className="min-h-[160px] flex flex-col justify-center border border-slate-150 rounded-2xl bg-slate-50 p-4">
                
                {sigActiveTab === 'type' && (
                  <div className="flex flex-col gap-4">
                    {fullName.trim() ? (
                      <div className="flex flex-col gap-2 max-h-[180px] overflow-y-auto pr-1">
                        {['Great Vibes', 'Alex Brush', 'Allura', 'Playball'].map((font) => (
                          <label 
                            key={font}
                            className={`flex items-center justify-between p-3 bg-white border rounded-xl cursor-pointer hover:border-blue-300 transition-all ${sigFont === font ? 'border-blue-600 shadow-sm' : 'border-slate-150'}`}
                            onClick={() => setSigFont(font)}
                          >
                            <div className="flex items-center gap-2">
                              <input 
                                type="radio" 
                                checked={sigFont === font}
                                onChange={() => setSigFont(font)}
                                className="text-blue-600 focus:ring-blue-500"
                              />
                              <span 
                                style={{ fontFamily: `"${font}", cursive`, color: sigColor }} 
                                className="text-3xl pl-3 select-none"
                              >
                                {modalTarget === 'signature' ? fullName : initials || fullName.substring(0, 2)}
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-400 font-medium">{font}</span>
                          </label>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 text-center font-medium">Please enter your Full Name above to view handwritten styles.</p>
                    )}

                    {fullName.trim() && (
                      <div className="flex items-center gap-2 border-t border-slate-100 pt-3">
                        <span className="text-xs text-slate-550 font-bold">Color:</span>
                        {['#000000', '#0000ff', '#ff0000', '#10b981'].map(color => (
                          <button 
                            key={color}
                            type="button"
                            onClick={() => setSigColor(color)}
                            style={{ backgroundColor: color }}
                            className={`w-6 h-6 rounded-full border border-slate-200 transition-all ${sigColor === color ? 'ring-2 ring-offset-2 ring-blue-500 scale-110' : 'hover:scale-105'}`}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {sigActiveTab === 'draw' && (
                  <div className="flex flex-col items-center gap-2">
                    <canvas
                      ref={canvasDrawRef}
                      width={500}
                      height={155}
                      onMouseDown={startDrawingSignature}
                      onMouseMove={drawSignatureMove}
                      onMouseUp={stopDrawingSignatureFlow}
                      onMouseLeave={stopDrawingSignatureFlow}
                      onTouchStart={startDrawingSignature}
                      onTouchMove={drawSignatureMove}
                      onTouchEnd={stopDrawingSignatureFlow}
                      className="border border-slate-200 rounded-xl bg-white cursor-crosshair max-w-full"
                    />
                    <div className="w-full flex justify-between items-center px-1">
                      <span className="text-[10px] text-slate-400 font-medium">Draw signature inside box</span>
                      <button 
                        type="button" 
                        onClick={() => {
                          const canvas = canvasDrawRef.current;
                          if (canvas) {
                            const ctx = canvas.getContext('2d');
                            ctx?.clearRect(0, 0, canvas.width, canvas.height);
                          }
                        }} 
                        className="text-xs text-rose-500 hover:text-rose-600 font-bold"
                      >
                        Clear Pad
                      </button>
                    </div>
                  </div>
                )}

                {sigActiveTab === 'upload' && (
                  <div className="flex flex-col items-center justify-center py-4">
                    <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-blue-500 bg-white rounded-xl cursor-pointer p-6 transition-all w-full max-w-sm text-center">
                      <svg className="w-10 h-10 text-slate-355 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <span className="text-xs font-bold text-slate-700">Upload signature image file</span>
                      <span className="text-[10px] text-slate-400 mt-1">PNG, JPG, SVG are supported</span>
                      <input 
                        type="file" 
                        accept="image/*" 
                        className="hidden" 
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const r = new FileReader();
                          r.onload = (ev) => {
                            if (ev.target?.result) {
                              if (modalTarget === 'signature') {
                                setSignatureImage(ev.target.result as string);
                              } else {
                                setInitialsImage(ev.target.result as string);
                              }
                              setShowModal(false);
                            }
                          };
                          r.readAsDataURL(file);
                        }}
                      />
                    </label>
                  </div>
                )}

              </div>

            </div>

            <div className="p-6 border-t border-slate-100 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-5 py-2.5 border border-slate-200 hover:bg-slate-55 text-slate-750 font-bold rounded-xl text-sm transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (sigActiveTab === 'type') {
                    const text = modalTarget === 'signature' ? fullName : initials || fullName.substring(0, 2);
                    if (!text.trim()) {
                      alert("Please enter details first.");
                      return;
                    }
                    const dataUrl = generateTypedSignature(text, sigFont, sigColor);
                    if (modalTarget === 'signature') {
                      setSignatureImage(dataUrl);
                    } else {
                      setInitialsImage(dataUrl);
                    }
                  } else if (sigActiveTab === 'draw') {
                    const canvas = canvasDrawRef.current;
                    if (canvas) {
                      const dataUrl = canvas.toDataURL('image/png');
                      if (modalTarget === 'signature') {
                        setSignatureImage(dataUrl);
                      } else {
                        setInitialsImage(dataUrl);
                      }
                    }
                  }
                  setShowModal(false);
                }}
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-sm transition-all shadow-md"
              >
                Apply Details
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
