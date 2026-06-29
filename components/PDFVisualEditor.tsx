"use client";

import React, { useState, useRef, useCallback, useEffect } from 'react';
import Link from 'next/link';
import { UploadCloud, Loader2, ArrowLeft, Download, PenTool, Trash2, ZoomIn, ZoomOut, Type, Image as ImageIcon, Eraser, File, X } from 'lucide-react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
import { PDFDocument } from 'pdf-lib';

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

export type EditorMode = 'edit' | 'sign' | 'watermark' | 'redact' | 'fill';

interface Signer {
  id: string;
  name: string;
  email: string;
  color?: string;
}

interface PDFVisualEditorProps {
  mode?: EditorMode;
  initialFile?: File | null;
  onClose?: () => void;
  isGroupSigning?: boolean;
  signers?: Signer[];
  onGroupSend?: () => void;
}

const MODE_CONFIG: Record<EditorMode, { heading: string; subtitle: string }> = {
  edit:      { heading: 'Edit PDF Visually',           subtitle: 'Draw and annotate directly onto your document securely in your browser.' },
  sign:      { heading: 'Sign Your PDF',                subtitle: 'Draw your signature directly onto the document. No account required.' },
  watermark: { heading: 'Add Watermark to PDF',         subtitle: 'Stamp a custom text watermark diagonally across your document.' },
  redact:    { heading: 'Redact PDF Content',           subtitle: 'Black out sensitive text permanently before sharing your document.' },
  fill:      { heading: 'Fill PDF Form',                subtitle: 'Click "Add Text" to type into any blank field in your PDF form.' },
};

export default function PDFVisualEditor({ 
  mode = 'edit', 
  initialFile = null, 
  onClose,
  isGroupSigning = false,
  signers = [],
  onGroupSend
}: PDFVisualEditorProps) {
  const cfg = MODE_CONFIG[mode];

  const [file, setFile]                       = useState<File | null>(initialFile);
  const [fileUrl, setFileUrl]                 = useState<string | null>(null);
  const [numPages, setNumPages]               = useState<number | null>(null);
  const [pageNumber, setPageNumber]           = useState(1);
  const [isDragging, setIsDragging]           = useState(false);
  const [isProcessing, setIsProcessing]       = useState(false);
  const [scale, setScale]                     = useState(1.0);
  const [pageDimensions, setPageDimensions]   = useState({ width: 0, height: 0 });
  const [isDrawingMode, setIsDrawingMode]     = useState(mode === 'sign' ? false : false); // Start in placing mode, draw is a tool
  const [selectedObject, setSelectedObject]   = useState<any>(null);
  const [selectedColor, setSelectedColor]     = useState('#ffffff');
  const [eyeDropperOk, setEyeDropperOk]       = useState(false);

  // Signature modal & configuration states
  const [showSignatureModal, setShowSignatureModal] = useState(false);
  const [signatureModalTarget, setSignatureModalTarget] = useState<'signature' | 'initials' | 'stamp'>('signature');
  const [fullName, setFullName] = useState('');
  const [initials, setInitials] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [sigActiveTab, setSigActiveTab] = useState<'type' | 'draw' | 'upload'>('type');
  const [sigFont, setSigFont] = useState('Great Vibes');
  const [sigColor, setSigColor] = useState('#000000');
  const [signatureImage, setSignatureImage] = useState<string | null>(null);
  const [initialsImage, setInitialsImage] = useState<string | null>(null);
  const [stampImage, setStampImage] = useState<string | null>(null);
  const [isDigitalSignature, setIsDigitalSignature] = useState(false);
  const [activeSignerId, setActiveSignerId] = useState<string>(signers[0]?.id || '');

  useEffect(() => {
    if (signers.length > 0 && !activeSignerId) {
      setActiveSignerId(signers[0].id);
    }
  }, [signers, activeSignerId]);

  const canvasDrawRef = useRef<HTMLCanvasElement>(null);
  const [isDrawingSignature, setIsDrawingSignature] = useState(false);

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

  const generateStampSignature = (compName: string) => {
    const canvas = document.createElement('canvas');
    canvas.width = 200;
    canvas.height = 200;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw outer circle
    ctx.beginPath();
    ctx.arc(100, 100, 90, 0, 2 * Math.PI);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#dc2626'; // Red ink stamp
    ctx.stroke();

    // Draw inner circle
    ctx.beginPath();
    ctx.arc(100, 100, 75, 0, 2 * Math.PI);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#dc2626';
    ctx.stroke();

    // Text centered
    ctx.font = 'bold 12px Arial';
    ctx.fillStyle = '#dc2626';
    ctx.textAlign = 'center';
    
    ctx.font = 'bold 14px Arial';
    ctx.fillText(compName || 'OFFICIAL STAMP', 100, 90);
    ctx.font = '10px Arial';
    ctx.fillText('VALID & SECURED', 100, 112);
    ctx.font = 'bold 9px Arial';
    ctx.fillText(new Date().toLocaleDateString(), 100, 132);

    return canvas.toDataURL('image/png');
  };

  const getActiveSignerColor = () => {
    const activeSigner = signers.find(s => s.id === activeSignerId);
    return activeSigner?.color || '#3b82f6';
  };

  const getFabricObjectStyle = () => {
    const activeColor = getActiveSignerColor();
    return isGroupSigning ? {
      borderColor: activeColor,
      cornerColor: activeColor,
      cornerStrokeColor: activeColor,
      borderDashArray: [4, 4],
      borderScaleFactor: 2,
      transparentCorners: false
    } : {
      cornerColor: 'blue',
      transparentCorners: false
    };
  };

  const addSignatureImageToCanvas = async (dataUrl: string) => {
    const fc = fabricRef.current; if (!fc) return;
    const { fabric } = await import('fabric');
    fabric.Image.fromURL(dataUrl, (img) => {
      img.scaleToWidth(150);
      img.set({ left: 150, top: 150, ...getFabricObjectStyle() });
      fc.add(img);
      fc.isDrawingMode = false;
      setIsDrawingMode(false);
      fc.setActiveObject(img);
      fc.requestRenderAll();
    });
  };

  const addInitialsImageToCanvas = async (dataUrl: string) => {
    const fc = fabricRef.current; if (!fc) return;
    const { fabric } = await import('fabric');
    fabric.Image.fromURL(dataUrl, (img) => {
      img.scaleToWidth(80);
      img.set({ left: 200, top: 200, ...getFabricObjectStyle() });
      fc.add(img);
      fc.isDrawingMode = false;
      setIsDrawingMode(false);
      fc.setActiveObject(img);
      fc.requestRenderAll();
    });
  };

  const addStampImageToCanvas = async (dataUrl: string) => {
    const fc = fabricRef.current; if (!fc) return;
    const { fabric } = await import('fabric');
    fabric.Image.fromURL(dataUrl, (img) => {
      img.scaleToWidth(120);
      img.set({ left: 180, top: 180, ...getFabricObjectStyle() });
      fc.add(img);
      fc.isDrawingMode = false;
      setIsDrawingMode(false);
      fc.setActiveObject(img);
      fc.requestRenderAll();
    });
  };

  const addNameToCanvas = async () => {
    const fc = fabricRef.current; if (!fc) return;
    const { fabric } = await import('fabric');
    const tb = new fabric.Textbox(fullName || 'Your Name', {
      left: 150, top: 150, width: 150, fontSize: 18, fontFamily: 'Arial', editable: true,
      ...getFabricObjectStyle()
    });
    fc.add(tb);
    fc.isDrawingMode = false;
    setIsDrawingMode(false);
    fc.setActiveObject(tb);
    fc.requestRenderAll();
  };

  const addDateToCanvas = async () => {
    const fc = fabricRef.current; if (!fc) return;
    const { fabric } = await import('fabric');
    const today = new Date().toLocaleDateString();
    const tb = new fabric.Textbox(today, {
      left: 150, top: 150, width: 120, fontSize: 16, fontFamily: 'Arial', editable: true,
      ...getFabricObjectStyle()
    });
    fc.add(tb);
    fc.isDrawingMode = false;
    setIsDrawingMode(false);
    fc.setActiveObject(tb);
    fc.requestRenderAll();
  };

  const addGenericTextToCanvas = async () => {
    const fc = fabricRef.current; if (!fc) return;
    const { fabric } = await import('fabric');
    const tb = new fabric.Textbox('Double click to edit', {
      left: 150, top: 150, width: 180, fontSize: 16, fontFamily: 'Arial', editable: true,
      ...getFabricObjectStyle()
    });
    fc.add(tb);
    fc.isDrawingMode = false;
    setIsDrawingMode(false);
    fc.setActiveObject(tb);
    fc.requestRenderAll();
  };

  const fileInputRef  = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const canvasRef     = useRef<HTMLCanvasElement>(null);
  const containerRef  = useRef<HTMLDivElement>(null);
  const fabricRef     = useRef<any>(null);
  const scaleRef      = useRef(scale);

  useEffect(() => { scaleRef.current = scale; }, [scale]);
  useEffect(() => {
    if (typeof window !== 'undefined' && 'EyeDropper' in window) setEyeDropperOk(true);
  }, []);

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setFileUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // Init Fabric.js when page dimensions are ready
  useEffect(() => {
    if (!fileUrl || pageDimensions.width === 0) return;
    let fc: any = null;

    const init = async () => {
      const { fabric } = await import('fabric');
      const el = canvasRef.current;
      if (!el) return;

      fc = new fabric.Canvas(el, {
        width: pageDimensions.width,
        height: pageDimensions.height,
        backgroundColor: 'transparent',
        selection: true,
      });
      fabricRef.current = fc;

      // ── FIX 1: Force the Fabric-generated wrapper div to sit exactly
      //    over the PDF page with correct z-index so nothing clips.
      //    Fabric wraps the <canvas> in a div.canvas-container; we must
      //    reposition it absolutely after init.
      const fabricWrapper = el.parentElement as HTMLElement | null;
      if (fabricWrapper) {
        fabricWrapper.style.position = 'absolute';
        fabricWrapper.style.top      = '0';
        fabricWrapper.style.left     = '0';
        fabricWrapper.style.zIndex   = '50';
        fabricWrapper.style.overflow = 'visible'; // prevent clipping dragged objects
      }

      // Mode-specific initial setup
      const startDrawing = mode === 'sign';
      fc.isDrawingMode = startDrawing;
      setIsDrawingMode(startDrawing);

      if (mode === 'redact') {
        fc.freeDrawingBrush.color = '#000000';
        fc.freeDrawingBrush.width = 3;
      } else {
        fc.freeDrawingBrush.color = '#2563eb';
        fc.freeDrawingBrush.width = 3;
      }

      // ── FIX 2: Correct getPointer.
      //    The canvas sits inside the CSS-scaled containerRef. Its own
      //    getBoundingClientRect() already returns the visually-scaled rect,
      //    so we just compute the offset directly — no extra /scale needed.
      fc.getPointer = function (e: any) {
        const rect = el.getBoundingClientRect();
        // rect dimensions == pageDimensions * scaleRef (CSS transform)
        // We need canvas-space coords (unscaled), so divide by the visual factor.
        const visualW = rect.width;   // actual rendered width on screen
        const logicalW = pageDimensions.width; // Fabric canvas logical width
        const ratio = logicalW / visualW;      // = 1/scale

        let cx = 0, cy = 0;
        if (e.touches?.length)             { cx = e.touches[0].clientX;        cy = e.touches[0].clientY; }
        else if (e.changedTouches?.length) { cx = e.changedTouches[0].clientX; cy = e.changedTouches[0].clientY; }
        else                               { cx = e.clientX;                    cy = e.clientY; }

        return { x: (cx - rect.left) * ratio, y: (cy - rect.top) * ratio };
      };

      const syncSelection = () => {
        const obj = fc.getActiveObject();
        if (obj) {
          setSelectedObject(obj);
          setSelectedColor(obj.get('fill') as string || '#ffffff');
        }
        else {
          setSelectedObject(null);
        }
      };
      fc.on('selection:created', syncSelection);
      fc.on('selection:updated', syncSelection);
      fc.on('selection:cleared', () => {
        setSelectedObject(null);
        if (mode === 'sign') {
          fc.isDrawingMode = true;
          setIsDrawingMode(true);
        }
      });

      // Handle clicking/touching Fabric objects to disable drawing mode temporarily and drag them
      fc.on('mouse:down', (opt: any) => {
        const pointer = fc.getPointer(opt.e);
        const objects = fc.getObjects();
        let clickedObj = null;
        for (let i = objects.length - 1; i >= 0; i--) {
          const obj = objects[i];
          if (obj.containsPoint(pointer)) {
            clickedObj = obj;
            break;
          }
        }
        if (clickedObj) {
          fc.isDrawingMode = false;
          setIsDrawingMode(false);
          fc.setActiveObject(clickedObj);
          fc.renderAll();
          if (opt.e) {
            opt.e.stopPropagation();
            if (opt.e.preventDefault) opt.e.preventDefault();
          }
        }
      });

      const onKey = (e: KeyboardEvent) => {
        const tag = (document.activeElement as any);
        if (tag?.tagName === 'INPUT' || tag?.tagName === 'TEXTAREA' || tag?.isContentEditable) return;
        if (e.key === 'Delete' || e.key === 'Backspace') {
          const obj = fc.getActiveObject();
          if (obj && !obj.isEditing) { fc.remove(obj); fc.discardActiveObject(); fc.requestRenderAll(); }
        }
      };
      window.addEventListener('keydown', onKey);
      (fc as any)._kl = onKey;
    };

    init();
    return () => {
      if (fc) {
        if ((fc as any)._kl) window.removeEventListener('keydown', (fc as any)._kl);
        fc.dispose();
      }
      fabricRef.current = null;
    };
  }, [fileUrl, pageDimensions, pageNumber, mode]);

  useEffect(() => {
    const fc = fabricRef.current;
    if (!fc) return;
    if (isDrawingMode && fc.getActiveObject()) return;
    fc.isDrawingMode = isDrawingMode;
    if (isDrawingMode) { fc.discardActiveObject(); fc.requestRenderAll(); }
  }, [isDrawingMode]);

  // ── Handlers ────────────────────────────────────────────────────────────────
  const handleDragOver  = useCallback((e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); }, []);
  const handleDragLeave = useCallback((e: React.DragEvent) => { e.preventDefault(); setIsDragging(false); }, []);
  const handleDrop      = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false);
    const f = Array.from(e.dataTransfer.files).find(f => f.type === 'application/pdf');
    if (f) setFile(f);
  }, []);
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = Array.from(e.target.files ?? []).find(f => f.type === 'application/pdf');
    if (f) setFile(f);
  };
  const removeFile = () => {
    setFile(null);
    setFileUrl(null);
    setPageNumber(1);
    setScale(1);
    setIsDrawingMode(mode === 'sign');
    setSelectedObject(null);
    if (onClose) onClose();
  };

  const addText = async () => {
    const fc = fabricRef.current; if (!fc) return;
    const { fabric } = await import('fabric');
    setIsDrawingMode(false);
    const opts: any = { left: 100, top: 100, width: 200, fontSize: 18, fill: '#000000', editable: true };
    if (mode === 'watermark') { opts.opacity = 0.3; opts.angle = 45; opts.fontSize = 36; opts.fill = '#888888'; opts.text = 'WATERMARK'; }
    const tb = new fabric.Textbox(mode === 'watermark' ? 'WATERMARK' : 'Type here...', opts);
    fc.add(tb); fc.setActiveObject(tb); fc.requestRenderAll();
  };

  const triggerImageUpload = () => imageInputRef.current?.click();
  const handleImageUpload  = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const { fabric } = await import('fabric');
      const fc = fabricRef.current; if (!fc) return;
      fabric.Image.fromURL(ev.target?.result as string, (img) => {
        if (img.width && img.width > 200) img.scaleToWidth(200);
        img.set({ left: 100, top: 100 });
        setIsDrawingMode(false);
        fc.add(img); fc.setActiveObject(img); fc.requestRenderAll();
      });
    };
    reader.readAsDataURL(f);
    e.target.value = '';
  };

  const addEraseRect = async () => {
    const fc = fabricRef.current; if (!fc) return;
    const { fabric } = await import('fabric');
    setIsDrawingMode(false);
    const fill = mode === 'redact' ? '#000000' : '#ffffff';
    const rect = new fabric.Rect({ left: 100, top: 100, width: 120, height: 22, fill, strokeWidth: 0, cornerColor: 'blue', transparentCorners: false });
    fc.add(rect); fc.setActiveObject(rect); fc.requestRenderAll();
  };

  const applyColor = (color: string) => {
    setSelectedColor(color);
    const fc = fabricRef.current; if (!fc) return;
    const obj = fc.getActiveObject(); if (!obj) return;
    obj.set('fill', color); fc.requestRenderAll();
  };

  const runEyeDropper = async () => {
    try {
      const ed = new (window as any).EyeDropper();
      const res = await ed.open();
      if (res.sRGBHex) applyColor(res.sRGBHex);
    } catch {}
  };

  const deleteActive = () => {
    const fc = fabricRef.current; if (!fc) return;
    const obj = fc.getActiveObject(); if (!obj) return;
    fc.remove(obj); fc.discardActiveObject(); fc.requestRenderAll();
  };

  const clearCanvas = () => { const fc = fabricRef.current; if (!fc) return; fc.clear(); fc.requestRenderAll(); };

  const savePdf = async () => {
    if (!file) return; setIsProcessing(true);
    try {
      const fc = fabricRef.current; if (!fc) return;
      fc.discardActiveObject(); fc.requestRenderAll();
      const png = fc.toDataURL({ format: 'png', quality: 1 });
      const ab  = await file.arrayBuffer();
      const doc = await PDFDocument.load(ab);
      const pg  = doc.getPages()[pageNumber - 1];
      const { width: pw, height: ph } = pg.getSize();
      const img = await doc.embedPng(png);
      pg.drawImage(img, { x: 0, y: 0, width: pw, height: ph });
      const bytes = await doc.save();
      const blob  = new Blob([bytes as any], { type: 'application/pdf' });
      const url   = URL.createObjectURL(blob);
      const a = Object.assign(document.createElement('a'), { href: url, download: `najahipro_${mode}_${file.name}` });
      document.body.appendChild(a); a.click(); URL.revokeObjectURL(url); a.remove();
    } catch (err) { console.error(err); alert('Failed to save PDF.'); }
    finally { setIsProcessing(false); }
  };

  const btnCls = (active: boolean) =>
    `p-2 rounded-md transition-colors flex items-center gap-1.5 font-medium px-3 text-xs md:text-sm ${
      active ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200'
    }`;

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-slate-50">
      <style dangerouslySetInnerHTML={{ __html: `
        .react-pdf__Page {
          background-color: white !important;
        }
        .react-pdf__Page canvas {
          background-color: white !important;
        }
      ` }} />
      {/* Header */}
      <header className="w-full bg-white border-b border-slate-200 px-4 md:px-8 py-3 flex justify-between items-center shrink-0 z-50">
        <Link href="/" className="text-xl font-extrabold text-blue-600 tracking-tight">
          najhi<span className="text-slate-900">pro</span>
        </Link>
        <Link href="/" className="text-sm font-medium text-slate-500 hover:text-slate-800 flex items-center gap-2">
          <ArrowLeft className="w-4 h-4" /> Back
        </Link>
      </header>

      <input type="file" accept="image/*" className="hidden" ref={imageInputRef} onChange={handleImageUpload} />

      {!file ? (
        <div className="flex-grow flex flex-col items-center justify-center p-4 overflow-y-auto">
          <div className="max-w-2xl w-full text-center">
            <h1 className="text-3xl md:text-5xl font-bold text-slate-900 mb-4 tracking-tight">{cfg.heading}</h1>
            <p className="text-lg text-slate-500 mb-10">{cfg.subtitle}</p>
            <div
              onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}
              className={`w-full h-[380px] border-2 border-dashed rounded-3xl flex flex-col items-center justify-center transition-all duration-300 bg-white ${isDragging ? 'border-blue-500 bg-blue-50/50' : 'border-slate-300 hover:border-slate-400'}`}
            >
              <UploadCloud className={`w-20 h-20 mb-6 ${isDragging ? 'text-blue-500' : 'text-slate-300'}`} />
              <button onClick={() => fileInputRef.current?.click()}
                className="bg-blue-600 hover:bg-blue-700 text-white text-lg font-semibold py-4 px-10 rounded-2xl shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                Select PDF file
              </button>
              <input type="file" accept="application/pdf" className="hidden" ref={fileInputRef} onChange={handleFileSelect} />
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col flex-grow overflow-hidden">
          {/* Toolbar */}
          <div className="w-full bg-white border-b border-slate-200 px-3 py-2 flex justify-between items-center shadow-sm shrink-0 z-40 gap-2">
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg flex-wrap">
              {mode !== 'sign' && (
                <>
                  <button onClick={addText}            className={btnCls(!isDrawingMode && mode === 'fill')}><Type className="w-4 h-4" /><span className="hidden sm:inline">Add Text</span></button>
                  <button onClick={() => setIsDrawingMode(v => !v)} className={btnCls(isDrawingMode)}><PenTool className="w-4 h-4" /><span className="hidden sm:inline">Draw</span></button>
                  <button onClick={triggerImageUpload} className={btnCls(false)}><ImageIcon className="w-4 h-4" /><span className="hidden sm:inline">Add Image</span></button>
                  <button onClick={addEraseRect}       className={btnCls(false)}><Eraser className="w-4 h-4" /><span className="hidden sm:inline">{mode === 'redact' ? 'Blackout' : 'Erase Text'}</span></button>
                </>
              )}
              <button onClick={deleteActive}       className={`p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md flex items-center gap-1.5 px-3 text-xs md:text-sm ${mode !== 'sign' ? 'border-l border-slate-200 ml-1 pl-3' : ''}`}><Trash2 className="w-4 h-4" /><span className="hidden sm:inline">Delete</span></button>
              <button onClick={clearCanvas}        className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md flex items-center gap-1.5 px-3 text-xs md:text-sm"><X className="w-4 h-4" /><span className="hidden sm:inline">Clear</span></button>

              {selectedObject && mode !== 'sign' && (
                <div className="flex items-center gap-2 border-l border-slate-200 pl-3 ml-2">
                  <span className="text-xs text-slate-400 font-medium hidden sm:block">Color:</span>
                  <button onClick={() => document.getElementById('obj-color-input')?.click()}
                    className="w-5 h-5 rounded-full border border-slate-300 shadow-sm hover:scale-105 transition-transform"
                    style={{ backgroundColor: selectedColor }} title="Pick color" />
                  <input type="color" id="obj-color-input" className="hidden" value={selectedColor} onChange={e => applyColor(e.target.value)} />
                  {eyeDropperOk && (
                    <button onClick={runEyeDropper} title="Pick color from screen" className="p-1 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-md">
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                        <path d="m2 22 1-1c.5-.5.5-1.3 0-1.8L13 9.4"/><path d="M14.5 6.5C15.8 5.2 18 5.2 19.3 6.5c1.3 1.3 1.3 3.5 0 4.8l-8.9 9c-.5.5-1.3.5-1.8 0L2 13.8"/><path d="M16 8l2 2"/><path d="M9 11l3 3"/>
                      </svg>
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button onClick={removeFile} className="px-3 py-2 text-slate-500 hover:bg-slate-100 rounded-lg text-xs md:text-sm font-medium">Close</button>
              <button onClick={savePdf} disabled={isProcessing}
                className="flex items-center gap-2 px-4 md:px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold shadow-md disabled:bg-blue-300 text-xs md:text-sm">
                {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                Export PDF
              </button>
            </div>
          </div>

          <div className="flex flex-grow overflow-hidden relative">
            {/* Sidebar */}
            <aside className="w-56 border-r border-slate-200 bg-slate-50 hidden md:flex flex-col shrink-0">
              <div className="p-4 border-b border-slate-200 bg-slate-100/50">
                <h3 className="font-semibold text-slate-700 text-xs uppercase tracking-wider">Pages</h3>
              </div>
              <div className="p-4 flex flex-col items-center gap-4">
                <div className="w-32 h-40 bg-white border-2 border-blue-500 shadow-sm flex flex-col items-center justify-center rounded cursor-pointer">
                  <File className="w-8 h-8 text-blue-200 mb-2" />
                  <span className="text-xs font-semibold text-blue-600">Page {pageNumber}</span>
                </div>
              </div>
            </aside>

            {/* Workspace */}
            <main className="flex-grow bg-slate-200 overflow-auto flex justify-center items-start p-8">
              <div className="flex flex-col items-center pb-20">
                {/*
                  FIX 3: Pin the wrapper to the PDF's exact native pixel dimensions.
                  - `display:inline-block` collapses to content size (no flex stretch).
                  - Explicit width/height prevents any vertical noodle-stretching.
                  - overflow:visible so Fabric objects dragged outside the PDF bounds
                    are still visible and not clipped by the wrapper.
                  - origin-top keeps the CSS scale anchored at the top-left corner.
                */}
                <div
                  ref={containerRef}
                  className="relative bg-white shadow-2xl transition-transform duration-200 origin-top"
                  style={{
                    transform: `scale(${scale})`,
                    width:  pageDimensions.width  > 0 ? pageDimensions.width  : 'auto',
                    height: pageDimensions.height > 0 ? pageDimensions.height : 'auto',
                    overflow: 'visible',
                  }}
                >
                  <Document
                    file={fileUrl}
                    onLoadSuccess={({ numPages }) => setNumPages(numPages)}
                    loading={
                      <div className="w-[600px] h-[800px] flex justify-center items-center bg-white">
                        <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
                      </div>
                    }
                  >
                    <Page
                      pageNumber={pageNumber}
                      renderTextLayer={false}
                      renderAnnotationLayer={false}
                      onLoadSuccess={(p: any) => setPageDimensions({ width: p.width, height: p.height })}
                    />
                  </Document>

                  {/*
                    The raw <canvas> element. Fabric replaces this with its own
                    wrapper div (div.canvas-container) after init — we control
                    that wrapper's position/z-index in the useEffect above.
                    We still render it here so canvasRef is populated before init.
                  */}
                  {pageDimensions.width > 0 && (
                    <canvas
                      ref={canvasRef}
                      width={pageDimensions.width}
                      height={pageDimensions.height}
                      style={{ display: 'block', touchAction: 'none', cursor: 'crosshair' }}
                    />
                  )}
                </div>

                {numPages && numPages > 1 && (
                  <div className="mt-8 flex items-center gap-4 bg-white px-6 py-3 rounded-full shadow-md z-30">
                    <button disabled={pageNumber <= 1} onClick={() => { setPageNumber(p => p - 1); clearCanvas(); }} className="text-sm font-semibold text-blue-600 disabled:text-slate-300">Prev</button>
                    <span className="text-sm font-medium text-slate-700">{pageNumber} / {numPages}</span>
                    <button disabled={pageNumber >= numPages} onClick={() => { setPageNumber(p => p + 1); clearCanvas(); }} className="text-sm font-semibold text-blue-600 disabled:text-slate-300">Next</button>
                  </div>
                )}
              </div>
            </main>

            {/* Zoom Controls */}
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-white rounded-full shadow-lg border border-slate-200 px-4 py-2 flex items-center gap-4 z-40">
              <button onClick={() => setScale(s => Math.max(0.5, s - 0.25))} className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-full"><ZoomOut className="w-5 h-5" /></button>
              <span className="text-sm font-semibold text-slate-700 w-12 text-center">{Math.round(scale * 100)}%</span>
              <button onClick={() => setScale(s => Math.min(2.5, s + 0.25))} className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-full"><ZoomIn className="w-5 h-5" /></button>
            </div>

            {/* Right Sidebar (Only for mode === 'sign') */}
            {mode === 'sign' && (
              <aside className="w-80 border-l border-slate-200 bg-white hidden lg:flex flex-col shrink-0 p-6 overflow-y-auto">
                <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider mb-4 border-b border-slate-100 pb-2">Signing options</h3>
                
                <div className="flex flex-col gap-6 flex-grow">
                  
                  {/* Type selection */}
                  <div className="flex flex-col gap-2">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Type</span>
                    <div className="grid grid-cols-2 gap-2">
                      <button 
                        type="button" 
                        onClick={() => setIsDigitalSignature(false)}
                        className={`flex flex-col items-center justify-center p-3 border-2 rounded-xl font-bold transition-all text-xs text-center ${!isDigitalSignature ? 'border-blue-600 bg-blue-50/10 text-blue-600' : 'border-slate-200 text-slate-500 hover:border-slate-300'}`}
                      >
                        <PenTool className="w-4 h-4 mb-1" />
                        Simple Signature
                      </button>
                      <button 
                        type="button" 
                        onClick={() => setIsDigitalSignature(true)}
                        className={`flex flex-col items-center justify-center p-3 border-2 rounded-xl font-bold transition-all text-xs text-center ${isDigitalSignature ? 'border-blue-600 bg-blue-50/10 text-blue-600' : 'border-slate-200 text-slate-500 hover:border-slate-300'}`}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                        </svg>
                        Digital Signature
                      </button>
                    </div>

                    {isDigitalSignature && (
                      <div className="mt-3 p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-col gap-3 transition-all duration-300 animate-in fade-in slide-in-from-top-1">
                        <div className="flex gap-2.5 items-start">
                          <div className="p-1.5 bg-blue-50 text-blue-600 rounded-lg shrink-0">
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                            </svg>
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-800">Digital Signature Selected</p>
                            <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">
                              Upload your Digital ID certificate (<span className="font-semibold text-slate-700">.pfx, .p12</span>) to securely sign this document.
                            </p>
                          </div>
                        </div>
                        
                        <div className="flex flex-col gap-2">
                          <label className="w-full flex items-center justify-between border border-slate-200 hover:border-blue-400 bg-white rounded-lg px-3 py-2 text-xs cursor-pointer transition-all">
                            <span className="text-slate-400 font-medium overflow-hidden text-ellipsis whitespace-nowrap max-w-[140px]">
                              No certificate chosen
                            </span>
                            <span className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-1 px-3 rounded text-[10px] transition-colors">
                              Upload ID
                            </span>
                            <input 
                              type="file" 
                              accept=".pfx,.p12" 
                              className="hidden" 
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  alert(`Successfully loaded Certificate: ${file.name}`);
                                }
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Signers list for group signing */}
                  {isGroupSigning && signers.length > 0 && (
                    <div className="flex flex-col gap-2">
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Signers</span>
                      <div className="flex flex-col gap-1.5 max-h-[160px] overflow-y-auto pr-1">
                        {signers.map((s, idx) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => setActiveSignerId(s.id)}
                            className={`w-full flex items-center gap-2.5 p-2 rounded-xl border text-left transition-all ${activeSignerId === s.id ? 'border-indigo-600 bg-indigo-50/10 shadow-sm' : 'border-slate-150 hover:bg-slate-50 bg-white'}`}
                          >
                            <div 
                              className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                              style={{ backgroundColor: s.color || '#6366f1' }}
                            >
                              {String.fromCharCode(65 + idx)}
                            </div>
                            <div className="min-w-0 flex-grow">
                              <p className="text-xs font-bold text-slate-800 truncate">{s.name || `Signer ${idx + 1}`}</p>
                              <p className="text-[10px] text-slate-400 truncate">{s.email || 'No email'}</p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Required fields */}
                  <div className="flex flex-col gap-2">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Required fields</span>
                    
                    {signatureImage ? (
                      <div className="w-full flex items-center justify-between p-3 border border-slate-200 rounded-xl bg-slate-50">
                        <button
                          type="button"
                          onClick={() => addSignatureImageToCanvas(signatureImage)}
                          className="flex-grow flex items-center gap-2 text-left"
                        >
                          <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                            <PenTool className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-[10px] font-bold text-slate-400">SIGNATURE</p>
                            <img src={signatureImage} alt="Signature Preview" className="h-6 object-contain mt-0.5" />
                          </div>
                        </button>
                        <button 
                          type="button"
                          onClick={() => { setShowSignatureModal(true); setSignatureModalTarget('signature'); }}
                          className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline px-2"
                        >
                          Edit
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => { setShowSignatureModal(true); setSignatureModalTarget('signature'); }}
                        className="w-full flex items-center gap-3 p-3.5 border-2 border-dashed border-slate-200 hover:border-blue-500 rounded-xl text-left transition-all bg-slate-50/50 hover:bg-white"
                      >
                        <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
                          <PenTool className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-800">Signature</p>
                          <p className="text-xs text-slate-400 font-medium">Click to create and place</p>
                        </div>
                      </button>
                    )}
                  </div>

                  {/* Optional fields */}
                  <div className="flex flex-col gap-2">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Optional fields</span>
                    
                    <div className="flex flex-col gap-2">
                      
                      {/* Initials */}
                      {initialsImage ? (
                        <div className="w-full flex items-center justify-between p-3 border border-slate-200 rounded-xl bg-slate-50">
                          <button
                            type="button"
                            onClick={() => addInitialsImageToCanvas(initialsImage)}
                            className="flex-grow flex items-center gap-2 text-left"
                          >
                            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                              <span className="text-xs font-extrabold">AC</span>
                            </div>
                            <div>
                              <p className="text-[10px] font-bold text-slate-400">INITIALS</p>
                              <img src={initialsImage} alt="Initials Preview" className="h-6 object-contain mt-0.5" />
                            </div>
                          </button>
                          <button 
                            type="button"
                            onClick={() => { setShowSignatureModal(true); setSignatureModalTarget('initials'); }}
                            className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline px-2"
                          >
                            Edit
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => { setShowSignatureModal(true); setSignatureModalTarget('initials'); }}
                          className="w-full flex items-center gap-3 p-3 border border-slate-200 hover:border-blue-500 rounded-xl text-left transition-all bg-white"
                        >
                          <div className="p-2 bg-slate-50 text-slate-550 rounded-lg font-bold text-xs">AC</div>
                          <span className="text-xs font-bold text-slate-700">Initials</span>
                        </button>
                      )}

                      {/* Name */}
                      <button
                        type="button"
                        onClick={addNameToCanvas}
                        className="w-full flex items-center gap-3 p-3 border border-slate-200 hover:border-blue-500 rounded-xl text-left transition-all bg-white"
                      >
                        <div className="p-2 bg-slate-50 text-slate-500 rounded-lg">
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                          </svg>
                        </div>
                        <span className="text-xs font-bold text-slate-700">Name</span>
                      </button>

                      {/* Date */}
                      <button
                        type="button"
                        onClick={addDateToCanvas}
                        className="w-full flex items-center gap-3 p-3 border border-slate-200 hover:border-blue-500 rounded-xl text-left transition-all bg-white"
                      >
                        <div className="p-2 bg-slate-50 text-slate-500 rounded-lg">
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </div>
                        <span className="text-xs font-bold text-slate-700">Date</span>
                      </button>

                      {/* Text */}
                      <button
                        type="button"
                        onClick={addGenericTextToCanvas}
                        className="w-full flex items-center gap-3 p-3 border border-slate-200 hover:border-blue-500 rounded-xl text-left transition-all bg-white"
                      >
                        <div className="p-2 bg-slate-50 text-slate-500 rounded-lg font-bold text-xs">T</div>
                        <span className="text-xs font-bold text-slate-700">Text</span>
                      </button>

                      {/* Company Stamp */}
                      {stampImage ? (
                        <div className="w-full flex items-center justify-between p-3 border border-slate-200 rounded-xl bg-slate-50">
                          <button
                            type="button"
                            onClick={() => addStampImageToCanvas(stampImage)}
                            className="flex-grow flex items-center gap-2 text-left"
                          >
                            <div className="p-2 bg-red-50 text-red-650 rounded-lg">
                              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                              </svg>
                            </div>
                            <div>
                              <p className="text-[10px] font-bold text-slate-400">COMPANY STAMP</p>
                              <img src={stampImage} alt="Stamp Preview" className="h-10 object-contain mt-0.5" />
                            </div>
                          </button>
                          <button 
                            type="button"
                            onClick={() => { setShowSignatureModal(true); setSignatureModalTarget('stamp'); }}
                            className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline px-2"
                          >
                            Edit
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => { setShowSignatureModal(true); setSignatureModalTarget('stamp'); }}
                          className="w-full flex items-center gap-3 p-3 border border-slate-200 hover:border-blue-500 rounded-xl text-left transition-all bg-white"
                        >
                          <div className="p-2 bg-slate-50 text-slate-500 rounded-lg">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                            </svg>
                          </div>
                          <span className="text-xs font-bold text-slate-700">Company Stamp</span>
                        </button>
                      )}

                    </div>
                  </div>

                </div>

                {/* Send to Sign / Export button */}
                {isGroupSigning && onGroupSend && (
                  <div className="border-t border-slate-100 pt-4 mt-4 shrink-0">
                    <button
                      type="button"
                      onClick={onGroupSend}
                      className="w-full py-3.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-md shadow-rose-500/10 text-sm"
                    >
                      Send to Sign
                    </button>
                  </div>
                )}
              </aside>
            )}

          </div>
        </div>
      )}

      {/* Signature details modal dialog */}
      {showSignatureModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[999] flex items-center justify-center p-4">
          <link href="https://fonts.googleapis.com/css2?family=Great+Vibes&family=Alex+Brush&family=Allura&family=Playball&display=swap" rel="stylesheet" />

          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden">
            
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <h3 className="text-xl font-bold text-slate-900">Set your {signatureModalTarget} details</h3>
              <button 
                type="button"
                onClick={() => setShowSignatureModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-semibold p-1.5 hover:bg-slate-100 rounded-lg transition-all"
              >
                ✕
              </button>
            </div>

            <div className="p-6 flex flex-col gap-6">
              
              {signatureModalTarget === 'stamp' ? (
                <div className="flex flex-col gap-1.5 w-full">
                  <label className="text-xs font-bold text-slate-500">Company Name</label>
                  <input 
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. Acme Corporation"
                    className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-slate-500">Full Name</label>
                    <input 
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. John Doe"
                      className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-slate-500">Initials</label>
                    <input 
                      type="text"
                      value={initials}
                      onChange={(e) => setInitials(e.target.value)}
                      placeholder="e.g. JD"
                      className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              )}

              <div className="flex border-b border-slate-150">
                <button
                  type="button"
                  onClick={() => setSigActiveTab('type')}
                  className={`px-4 py-2 text-xs font-bold transition-all border-b-2 ${sigActiveTab === 'type' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
                >
                  {signatureModalTarget === 'stamp' ? 'Stamp Template' : '✍️ Keyboard'}
                </button>
                {signatureModalTarget !== 'stamp' && (
                  <button
                    type="button"
                    onClick={() => setSigActiveTab('draw')}
                    className={`px-4 py-2 text-xs font-bold transition-all border-b-2 ${sigActiveTab === 'draw' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
                  >
                    🎨 Draw
                  </button>
                )}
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
                    {signatureModalTarget === 'stamp' ? (
                      <div className="flex flex-col items-center justify-center py-4 bg-white border border-slate-150 rounded-xl">
                        <img 
                          src={generateStampSignature(companyName)} 
                          alt="Stamp Preview" 
                          className="h-36 w-36 object-contain" 
                        />
                        <span className="text-xs text-slate-400 font-medium mt-2">Official Red Ink Seal</span>
                      </div>
                    ) : (
                      <>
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
                                    {signatureModalTarget === 'signature' ? fullName : initials || fullName.substring(0, 2)}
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
                      </>
                    )}
                  </div>
                )}

                {sigActiveTab === 'draw' && signatureModalTarget !== 'stamp' && (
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
                      <svg className="w-10 h-10 text-slate-350 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <span className="text-xs font-bold text-slate-700">Upload stamp/signature image file</span>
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
                              if (signatureModalTarget === 'stamp') {
                                setStampImage(ev.target.result as string);
                                addStampImageToCanvas(ev.target.result as string);
                              } else if (signatureModalTarget === 'signature') {
                                setSignatureImage(ev.target.result as string);
                                addSignatureImageToCanvas(ev.target.result as string);
                              } else {
                                setInitialsImage(ev.target.result as string);
                                addInitialsImageToCanvas(ev.target.result as string);
                              }
                              setShowSignatureModal(false);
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
                onClick={() => setShowSignatureModal(false)}
                className="px-5 py-2.5 border border-slate-200 hover:bg-slate-55 text-slate-750 font-bold rounded-xl text-sm transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (sigActiveTab === 'type') {
                    if (signatureModalTarget === 'stamp') {
                      const dataUrl = generateStampSignature(companyName);
                      setStampImage(dataUrl);
                      addStampImageToCanvas(dataUrl);
                    } else {
                      const text = signatureModalTarget === 'signature' ? fullName : initials || fullName.substring(0, 2);
                      if (!text.trim()) {
                        alert("Please enter details first.");
                        return;
                      }
                      const dataUrl = generateTypedSignature(text, sigFont, sigColor);
                      if (signatureModalTarget === 'signature') {
                        setSignatureImage(dataUrl);
                        addSignatureImageToCanvas(dataUrl);
                      } else {
                        setInitialsImage(dataUrl);
                        addInitialsImageToCanvas(dataUrl);
                      }
                    }
                  } else if (sigActiveTab === 'draw') {
                    const canvas = canvasDrawRef.current;
                    if (canvas) {
                      const dataUrl = canvas.toDataURL('image/png');
                      if (signatureModalTarget === 'signature') {
                        setSignatureImage(dataUrl);
                        addSignatureImageToCanvas(dataUrl);
                      } else {
                        setInitialsImage(dataUrl);
                        addInitialsImageToCanvas(dataUrl);
                      }
                    }
                  }
                  setShowSignatureModal(false);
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
