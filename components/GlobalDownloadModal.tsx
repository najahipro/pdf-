"use client";

import { useEffect, useState } from "react";
import { DownloadCloud, CheckCircle2, X } from "lucide-react";

export default function GlobalDownloadModal() {
  const [downloadInfo, setDownloadInfo] = useState<{ url: string; filename: string } | null>(null);

  useEffect(() => {
    const handleDownloadReady = (e: any) => {
      if (e.detail && e.detail.url) {
        setDownloadInfo({
          url: e.detail.url,
          filename: e.detail.filename || "najhipro_document.pdf"
        });
      }
    };

    window.addEventListener("showDownloadReady", handleDownloadReady);
    return () => window.removeEventListener("showDownloadReady", handleDownloadReady);
  }, []);

  if (!downloadInfo) return null;

  const handleClose = () => {
    // Revoke URL to free memory
    if (downloadInfo.url.startsWith("blob:")) {
      URL.revokeObjectURL(downloadInfo.url);
    }
    setDownloadInfo(null);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity" 
        onClick={handleClose}
      />
      
      {/* Modal Content */}
      <div className="relative bg-white rounded-3xl shadow-2xl max-w-md w-full p-8 flex flex-col items-center text-center animate-in fade-in zoom-in-95 duration-300">
        <button 
          onClick={handleClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>
        
        <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-6">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        
        <h2 className="text-2xl font-bold text-slate-900 mb-2 tracking-tight">Success!</h2>
        <p className="text-slate-500 mb-8 px-4">
          Your file has been processed successfully and is ready to download.
        </p>

        <a
          href={downloadInfo.url}
          download={downloadInfo.filename}
          onClick={() => {
            // Delay cleanup slightly to ensure download starts
            setTimeout(handleClose, 500);
          }}
          className="flex items-center justify-center gap-3 w-full bg-blue-600 hover:bg-blue-700 text-white text-lg font-semibold py-4 rounded-2xl shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 no-underline"
        >
          <DownloadCloud className="w-6 h-6" />
          Download File
        </a>
        
        <p className="text-xs text-slate-400 mt-5">
          For your security, this file will be permanently deleted from our servers in 2 hours.
        </p>
      </div>
    </div>
  );
}
