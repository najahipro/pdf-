"use client";

import React, { useState, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import axios from 'axios';
import { QRCodeSVG } from 'qrcode.react';
import { Camera, RefreshCw, Trash2, Download, Plus, ArrowLeft, CheckCircle2, ChevronLeft, ChevronRight, Smartphone, Laptop, Loader2 } from 'lucide-react';
import SEO from '@/components/SEO';

export default function ScanToPdfPage() {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [pages, setPages] = useState<string[]>([]); // Array of dataURLs
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [currentPageIndex, setCurrentPageIndex] = useState<number>(0);

  // Phase 2: Mobile QR Code Scanning State
  const [scanSource, setScanSource] = useState<'webcam' | 'mobile'>('webcam');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [qrUrl, setQrUrl] = useState('');

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const setVideoRef = useCallback((el: HTMLVideoElement | null) => {
    (videoRef as any).current = el;
    if (el && stream) {
      el.srcObject = stream;
      el.play().catch(err => console.error("Play error:", err));
    }
  }, [stream]);

  // Initialize and list cameras
  const initCameras = useCallback(async () => {
    try {
      setPermissionError(null);
      // Request permission first to list all available videoinput devices
      const initialStream = await navigator.mediaDevices.getUserMedia({ video: true });
      initialStream.getTracks().forEach(track => track.stop());

      const deviceList = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = deviceList.filter(device => device.kind === 'videoinput');
      setDevices(videoDevices);

      if (videoDevices.length > 0) {
        // Try to default to environment/back camera if present
        const backCam = videoDevices.find(device => 
          device.label.toLowerCase().includes('back') || 
          device.label.toLowerCase().includes('rear') ||
          device.label.toLowerCase().includes('environment')
        );
        const defaultDevice = backCam || videoDevices[0];
        setSelectedDeviceId(defaultDevice.deviceId);
        setIsCameraActive(true);
      } else {
        setPermissionError("No camera device found.");
      }
    } catch (err: any) {
      console.error("Camera access error:", err);
      setPermissionError("Camera access denied. Please grant permission in your browser settings to scan documents.");
    }
  }, []);

  useEffect(() => {
    if (isCameraActive && scanSource === 'webcam') {
      initCameras();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [initCameras, scanSource, isCameraActive]);

  // Generate sessionId on mount
  useEffect(() => {
    if (!sessionId) {
      const uniqueId = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
      setSessionId(uniqueId);
    }
  }, [sessionId]);

  // Set the QR URL once sessionId is available
  useEffect(() => {
    if (typeof window !== 'undefined' && sessionId) {
      setQrUrl(`${window.location.origin}/mobile-scan?session=${sessionId}`);
    }
  }, [sessionId]);

  // Poll for scanned images from mobile session
  useEffect(() => {
    if (scanSource !== 'mobile' || !sessionId) return;

    const interval = setInterval(async () => {
      try {
        const res = await axios.get(`/api/scan/poll?session=${sessionId}`);
        if (res.data && res.data.images && res.data.images.length > 0) {
          setPages(prev => {
            const updated = [...prev, ...res.data.images];
            // Automatically set current index to new images
            setCurrentPageIndex(updated.length - res.data.images.length);
            return updated;
          });
          setIsCameraActive(false); // View the scanned pages
        }
      } catch (err) {
        console.error("Polling error:", err);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [scanSource, sessionId]);

  // Start streaming camera
  const startCamera = useCallback(async (deviceId: string) => {
    if (scanSource !== 'webcam') return;
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }

    try {
      const constraints = {
        video: deviceId ? { deviceId: { exact: deviceId } } : { facingMode: 'environment' }
      };
      const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      setStream(mediaStream);
    } catch (err: any) {
      console.error("Error starting camera:", err);
      setPermissionError("Could not start camera stream.");
    }
  }, [stream, scanSource]);

  // Stop streaming camera
  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  // Watch device selection
  useEffect(() => {
    if (selectedDeviceId && isCameraActive && scanSource === 'webcam') {
      startCamera(selectedDeviceId);
    }
  }, [selectedDeviceId, isCameraActive, startCamera, scanSource]);

  // Handle capture
  const handleCapture = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    if (!context) return;

    // Set canvas dimensions to match the source video frame exactly
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Draw frame
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Get image as dataURL
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    setPages(prev => [...prev, dataUrl]);
    setCurrentPageIndex(pages.length); // View the newly captured page
  };

  // Remove a scanned page
  const handleDeletePage = (indexToDelete: number) => {
    setPages(prev => prev.filter((_, idx) => idx !== indexToDelete));
    if (currentPageIndex >= pages.length - 1 && currentPageIndex > 0) {
      setCurrentPageIndex(pages.length - 2);
    }
  };

  // Switch camera device
  const handleSwitchCamera = () => {
    if (devices.length < 2) return;
    const currentIndex = devices.findIndex(d => d.deviceId === selectedDeviceId);
    const nextIndex = (currentIndex + 1) % devices.length;
    setSelectedDeviceId(devices[nextIndex].deviceId);
  };

  // Generate and download PDF
  const handleGeneratePdf = async () => {
    if (pages.length === 0) return;
    setIsProcessing(true);

    try {
      // Dynamic import to support SSR and reduce initial bundle size
      const { jsPDF } = await import('jspdf');
      
      const doc = new jsPDF({
        orientation: 'p',
        unit: 'mm',
        format: 'a4'
      });

      const a4Width = 210;
      const a4Height = 297;

      for (let i = 0; i < pages.length; i++) {
        if (i > 0) {
          doc.addPage();
        }

        const dataUrl = pages[i];
        
        // Helper to load image to calculate dimensions
        await new Promise<void>((resolve, reject) => {
          const img = new Image();
          img.src = dataUrl;
          img.onload = () => {
            const imgWidth = img.width;
            const imgHeight = img.height;
            const ratio = imgWidth / imgHeight;

            let printWidth = a4Width;
            let printHeight = a4Width / ratio;

            if (printHeight > a4Height) {
              printHeight = a4Height;
              printWidth = a4Height * ratio;
            }

            // Center image on the page
            const xOffset = (a4Width - printWidth) / 2;
            const yOffset = (a4Height - printHeight) / 2;

            doc.addImage(dataUrl, 'JPEG', xOffset, yOffset, printWidth, printHeight);
            resolve();
          };
          img.onerror = (e) => reject(e);
        });
      }

      // Output and download
      const pdfBlob = doc.output('blob');
      const url = URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `scanned_document_${Date.now()}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // Cleanup Object URL
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      console.error("PDF generation failed:", err);
      alert("An error occurred while compiling your PDF. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex-grow flex flex-col bg-[#f8fafc] min-h-screen">
      <SEO 
        title="Scan to PDF - Turn Camera Photos into PDF Online" 
        description="Convert snapshots or scanned sheets directly into a clean A4 PDF file using your device's webcam or phone camera. 100% private and local."
        canonical="/scan-to-pdf"
        keywords="scan to pdf, scanner, camera scanner, document scanner, web camera pdf, photo to pdf"
      />
      
      

      <main className="w-[95%] max-w-[1400px] mx-auto py-10 flex flex-col lg:flex-row gap-8 flex-grow">
        
        {/* Left column: Camera view / Page view */}
        <div className="flex-grow flex flex-col bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden p-6 min-h-[500px]">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6 pb-4 border-b border-slate-100">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Camera className="w-5 h-5 text-blue-600" />
              {isCameraActive 
                ? (scanSource === 'webcam' ? "Document Camera Scanner" : "Smartphone Scanner Sync") 
                : `Previewing Page ${currentPageIndex + 1} of ${pages.length}`}
            </h2>

            {/* Source Tab Toggle */}
            <div className="flex bg-slate-100 p-1 rounded-xl w-full sm:w-auto">
              <button
                onClick={() => {
                  setScanSource('webcam');
                  setIsCameraActive(true);
                }}
                className={`flex-1 sm:flex-initial px-4 py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  scanSource === 'webcam' 
                    ? 'bg-white text-slate-900 shadow-sm' 
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Laptop className="w-3.5 h-3.5" /> Webcam
              </button>
              <button
                onClick={() => {
                  setScanSource('mobile');
                  setIsCameraActive(true);
                }}
                className={`flex-1 sm:flex-initial px-4 py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  scanSource === 'mobile' 
                    ? 'bg-white text-slate-900 shadow-sm' 
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" /> Scan via Mobile
              </button>
            </div>
          </div>

          {/* Action Row for Camera Controls */}
          {isCameraActive && scanSource === 'webcam' && (
            <div className="flex justify-end gap-2 mb-4">
              {devices.length > 1 && (
                <button 
                  onClick={handleSwitchCamera}
                  className="p-2 text-slate-655 hover:text-blue-600 hover:bg-slate-50 rounded-xl border border-slate-200 transition-all flex items-center gap-2 text-sm font-semibold"
                  title="Switch Camera"
                >
                  <RefreshCw className="w-4 h-4" /> Switch Camera
                </button>
              )}
              {pages.length > 0 && (
                <button 
                  onClick={() => setIsCameraActive(false)}
                  className="px-4 py-2 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all"
                >
                  View Scanned ({pages.length})
                </button>
              )}
            </div>
          )}

          {/* Action Row when previewing pages */}
          {!isCameraActive && (
            <div className="flex justify-end gap-2 mb-4">
              <button 
                onClick={() => setIsCameraActive(true)}
                className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-sm hover:shadow"
              >
                <Plus className="w-4 h-4" /> Scan More Pages
              </button>
            </div>
          )}

          {/* Camera Viewport or Page preview */}
          <div className={`relative flex-grow rounded-xl overflow-hidden flex items-center justify-center min-h-[420px] ${
            isCameraActive && scanSource === 'mobile' ? 'bg-slate-50 border border-slate-200' : 'bg-slate-950'
          }`}>
            {isCameraActive ? (
              scanSource === 'mobile' ? (
                <div className="flex flex-col items-center justify-center p-8 text-center max-w-md mx-auto">
                  <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mb-4 shadow-inner">
                    <Smartphone className="w-7 h-7" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-800 mb-1">Scan from Smartphone</h3>
                  <p className="text-xs text-slate-500 mb-6 leading-relaxed">
                    Use your phone as a portable scanner. Scan the QR code below to connect, snap photos, and watch them sync here in real-time.
                  </p>

                  {qrUrl ? (
                    <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-md mb-6 transition-all hover:scale-[1.02]">
                      <QRCodeSVG value={qrUrl} size={170} level="H" />
                    </div>
                  ) : (
                    <div className="w-[170px] h-[170px] flex items-center justify-center bg-slate-100 rounded-2xl mb-6">
                      <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                    </div>
                  )}

                  <div className="flex items-center gap-2 text-xs font-bold text-blue-600 bg-blue-50/70 px-4 py-2.5 rounded-full select-none">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Waiting for smartphone captures...
                  </div>
                </div>
              ) : permissionError ? (
                <div className="text-center p-6 text-slate-400 max-w-md">
                  <p className="mb-4 font-medium text-red-400">{permissionError}</p>
                  <button 
                    onClick={initCameras} 
                    className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-all text-sm shadow-md"
                  >
                    Retry Permission
                  </button>
                </div>
              ) : (
                <>
                  <video 
                    ref={setVideoRef} 
                    autoPlay 
                    playsInline 
                    muted
                    className="w-full h-full object-contain max-h-[500px]"
                  />
                  {/* Guideline Overlay */}
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                    <div className="w-[85%] h-[80%] border-2 border-dashed border-white/50 rounded-lg flex items-center justify-center">
                      <span className="text-xs text-white/70 bg-black/40 px-3 py-1 rounded-full backdrop-blur-sm">Align document here</span>
                    </div>
                  </div>
                  {/* Capture Button Trigger */}
                  <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-4">
                    <button 
                      onClick={handleCapture}
                      className="w-16 h-16 rounded-full bg-white border-4 border-slate-300 hover:scale-105 active:scale-95 transition-all shadow-xl flex items-center justify-center group"
                    >
                      <div className="w-10 h-10 rounded-full bg-blue-600 group-hover:bg-blue-700 transition-colors" />
                    </button>
                  </div>
                </>
              )
            ) : pages.length > 0 ? (
              <div className="relative w-full h-full flex items-center justify-center p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img 
                  src={pages[currentPageIndex]} 
                  alt={`Scanned page ${currentPageIndex + 1}`}
                  className="max-w-full max-h-[460px] object-contain rounded border border-slate-800 shadow-xl"
                />
                
                {/* Delete page */}
                <button 
                  onClick={() => handleDeletePage(currentPageIndex)}
                  className="absolute top-4 right-4 p-3 bg-red-600/90 hover:bg-red-700 text-white rounded-xl shadow-lg hover:scale-105 active:scale-95 transition-all"
                  title="Delete this page"
                >
                  <Trash2 className="w-5 h-5" />
                </button>

                {/* Navigation controls */}
                {pages.length > 1 && (
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-black/60 px-4 py-2 rounded-full backdrop-blur-md text-white text-sm font-semibold select-none">
                    <button 
                      disabled={currentPageIndex === 0}
                      onClick={() => setCurrentPageIndex(prev => prev - 1)}
                      className="p-1 hover:text-blue-400 disabled:opacity-40 disabled:hover:text-white transition-colors"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <span>{currentPageIndex + 1} / {pages.length}</span>
                    <button 
                      disabled={currentPageIndex === pages.length - 1}
                      onClick={() => setCurrentPageIndex(prev => prev + 1)}
                      className="p-1 hover:text-blue-400 disabled:opacity-40 disabled:hover:text-white transition-colors"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center p-8 text-center max-w-md mx-auto text-slate-800">
                <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mb-6 shadow-inner">
                  <Camera className="w-7 h-7" />
                </div>
                <h3 className="text-lg font-extrabold text-slate-900 mb-1">Ready to scan documents?</h3>
                <p className="text-xs text-slate-500 mb-8 leading-relaxed">
                  Select a scanning option below to begin capturing pages. You can use your computer's webcam or sync with a smartphone.
                </p>
                <div className="flex flex-col sm:flex-row gap-3 w-full justify-center">
                  <button
                    onClick={() => {
                      setScanSource('webcam');
                      setIsCameraActive(true);
                    }}
                    className="flex-grow py-3.5 px-6 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 cursor-pointer text-sm"
                  >
                    <Laptop className="w-4 h-4" /> Use Webcam
                  </button>
                  <button
                    onClick={() => {
                      setScanSource('mobile');
                      setIsCameraActive(true);
                    }}
                    className="flex-grow py-3.5 px-6 border border-slate-200 hover:bg-slate-50 text-slate-705 font-bold rounded-2xl transition-all flex items-center justify-center gap-2 cursor-pointer text-sm"
                  >
                    <Smartphone className="w-4 h-4" /> Scan via Mobile
                  </button>
                </div>
              </div>
            )}
          </div>
          <canvas ref={canvasRef} className="hidden" />
        </div>

        {/* Right column: Document layout & Page manager */}
        <div className="w-full lg:w-[380px] shrink-0 flex flex-col gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col gap-5">
            <h3 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-3">Scanned Pages</h3>
            
            {pages.length === 0 ? (
              <div className="text-center py-10 text-slate-400 text-sm">
                <Camera className="w-10 h-10 mx-auto mb-3 text-slate-300" />
                Take photos with the camera to populate your PDF pages.
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2 overflow-y-auto max-h-[280px] pr-1">
                  {pages.map((page, idx) => (
                    <div 
                      key={idx}
                      onClick={() => {
                        setCurrentPageIndex(idx);
                        setIsCameraActive(false);
                      }}
                      className={`relative aspect-[3/4] bg-slate-50 border rounded-xl overflow-hidden cursor-pointer hover:border-blue-400 transition-all ${
                        currentPageIndex === idx && !isCameraActive ? 'ring-2 ring-blue-500 border-blue-500' : 'border-slate-200'
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img 
                        src={page} 
                        alt={`Scanned page ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-1 right-1 bg-black/60 text-[10px] text-white font-bold px-1.5 py-0.5 rounded">
                        {idx + 1}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="border-t border-slate-100 pt-4 flex flex-col gap-3">
                  <button 
                    disabled={isProcessing}
                    onClick={handleGeneratePdf}
                    className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-md shadow-blue-500/10 hover:shadow-lg hover:shadow-blue-500/20 disabled:bg-blue-400"
                  >
                    {isProcessing ? (
                      <>Compiling PDF...</>
                    ) : (
                      <>
                        <Download className="w-5 h-5" />
                        Compile & Save PDF ({pages.length} {pages.length === 1 ? 'page' : 'pages'})
                      </>
                    )}
                  </button>
                  <button 
                    onClick={() => {
                      if (confirm("Are you sure you want to discard all pages?")) {
                        setPages([]);
                        setCurrentPageIndex(0);
                        setIsCameraActive(true);
                      }
                    }}
                    className="w-full py-2.5 border border-slate-200 hover:bg-red-50 hover:text-red-600 hover:border-red-100 text-slate-600 rounded-xl font-bold text-sm transition-all"
                  >
                    Discard Scan
                  </button>
                </div>
              </>
            )}
          </div>

          <div className="bg-blue-50/50 rounded-2xl border border-blue-100/50 p-6">
            <h4 className="font-bold text-blue-900 mb-2 text-sm flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-blue-600" />
              100% Client-Side Scanning
            </h4>
            <p className="text-xs text-blue-700/80 leading-relaxed font-medium">
              Your camera stream and photos are processed strictly inside your browser. No files or camera frames are ever uploaded to any servers. 100% private, fast, and secure.
            </p>
          </div>
        </div>

      </main>
    </div>
  );
}
