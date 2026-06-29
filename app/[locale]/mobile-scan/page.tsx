"use client";

import React, { useState, useRef, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import axios from 'axios';
import { Camera, Check, AlertTriangle, Loader2, RefreshCw } from 'lucide-react';
import SEO from '@/components/SEO';

function MobileScanContent() {
  const searchParams = useSearchParams();
  const session = searchParams.get('session');

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedCount, setUploadedCount] = useState(0);
  const [flashActive, setFlashActive] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Initialize and start mobile camera (preferring back camera)
  const startCamera = useCallback(async () => {
    try {
      setPermissionError(null);
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }

      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment',
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        }
      });
      setStream(mediaStream);
    } catch (err: any) {
      console.error("Camera startup failed:", err);
      setPermissionError("Camera access denied or unavailable. Please enable camera permissions in your mobile browser settings.");
    }
  }, [stream]);

  useEffect(() => {
    startCamera();
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const setVideoRef = useCallback((el: HTMLVideoElement | null) => {
    if (el && stream) {
      el.srcObject = stream;
      el.play().catch(err => console.error("Error playing video:", err));
    }
  }, [stream]);

  // Capture frame and send to server
  const handleCaptureAndUpload = async () => {
    if (!videoRef.current || !canvasRef.current || !session || isUploading) return;

    setIsUploading(true);
    setFlashActive(true);
    setTimeout(() => setFlashActive(false), 200);

    // Vibrate device if supported
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(100);
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    if (!context) {
      setIsUploading(false);
      return;
    }

    // Set high-quality capture resolutions
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;

    // Draw the current video frame onto the canvas
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    try {
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);

      await axios.post('/api/scan/upload', {
        session,
        image: dataUrl
      });

      setUploadedCount(prev => prev + 1);
    } catch (err) {
      console.error("Upload failed:", err);
      alert("Failed to send image to desktop. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  if (!session) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-900 text-white p-6 text-center">
        <AlertTriangle className="w-16 h-16 text-yellow-500 mb-4" />
        <h1 className="text-xl font-bold mb-2">Invalid Session</h1>
        <p className="text-sm text-slate-400 max-w-xs">
          This QR code has expired or is missing a valid session ID. Please generate a new QR code on your desktop.
        </p>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col bg-black min-h-screen text-white overflow-hidden">
      <SEO 
        title="Mobile Document Scanner - najhipro" 
        description="Scan documents directly using your mobile phone camera and sync them instantly to your desktop."
        canonical={`/mobile-scan?session=${session}`}
        keywords="mobile scan, sync scanner, qr scanner, phone camera to pdf"
      />
      <style>{`
        @keyframes flashAnimation {
          0% { opacity: 1; }
          100% { opacity: 0; }
        }
        .animate-flash {
          animation: flashAnimation 0.2s ease-out forwards;
        }
      `}</style>

      {/* Screen flash feedback overlay */}
      {flashActive && (
        <div className="absolute inset-0 bg-white z-50 animate-flash pointer-events-none" />
      )}

      {/* Header status bar */}
      

      {/* Camera Viewport */}
      <div className="flex-grow flex items-center justify-center relative">
        {permissionError ? (
          <div className="text-center p-6 max-w-sm z-20">
            <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <p className="text-sm font-medium mb-6 text-slate-300">{permissionError}</p>
            <button 
              onClick={startCamera} 
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-all shadow-md flex items-center gap-2 mx-auto"
            >
              <RefreshCw className="w-4 h-4" /> Retry Camera Access
            </button>
          </div>
        ) : (
          <video 
            ref={setVideoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover absolute inset-0"
          />
        )}

        {/* Framing Overlay Guide */}
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center p-6">
          <div className="w-full aspect-[3/4] max-w-md border-2 border-dashed border-white/40 rounded-2xl flex items-center justify-center">
            <span className="text-xs text-white/80 bg-black/50 px-3 py-1.5 rounded-full backdrop-blur-sm">
              Position document inside frame
            </span>
          </div>
        </div>
      </div>

      {/* Bottom control bar */}
      <div className="bg-black/90 p-8 flex flex-col items-center justify-center gap-4 border-t border-slate-900 shrink-0 z-30">
        <button
          disabled={!!permissionError || isUploading}
          onClick={handleCaptureAndUpload}
          className="w-20 h-20 rounded-full bg-white border-4 border-slate-350 hover:scale-105 active:scale-95 transition-all shadow-2xl flex items-center justify-center disabled:opacity-50 disabled:pointer-events-none group"
        >
          <div className="w-14 h-14 rounded-full bg-blue-600 flex items-center justify-center shadow-inner group-hover:bg-blue-700 transition-colors">
            {isUploading ? (
              <Loader2 className="w-7 h-7 text-white animate-spin" />
            ) : (
              <Camera className="w-7 h-7 text-white" />
            )}
          </div>
        </button>
        <span className="text-xs text-slate-400 font-medium">Tap button to scan and upload page</span>
      </div>

      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}

export default function MobileScanPage() {
  return (
    <Suspense fallback={
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-900 text-white p-6">
        <Loader2 className="w-10 h-10 animate-spin text-blue-500 mb-2" />
        <p className="text-sm text-slate-400">Loading mobile scanner...</p>
      </div>
    }>
      <MobileScanContent />
    </Suspense>
  );
}
