"use client";

import React, { useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import { UploadCloud, ArrowLeft, PenTool, Users, User, Plus, Trash2, Mail, CheckCircle2, FileText, Send, ChevronRight } from 'lucide-react';
import SEO from '@/components/SEO';
import PDFVisualEditor from '@/components/PDFVisualEditor';

interface Signer {
  id: string;
  name: string;
  email: string;
}

export default function SignPdfPage() {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Flow Step: 'upload' | 'choose' | 'only-me' | 'several' | 'several-edit' | 'success'
  const [step, setStep] = useState<'upload' | 'choose' | 'only-me' | 'several' | 'several-edit' | 'success'>('upload');

  // Invitation info
  const [signers, setSigners] = useState<Signer[]>([
    { id: '1', name: '', email: '' }
  ]);
  const [senderName, setSenderName] = useState('');
  const [customMessage, setCustomMessage] = useState('');
  const [isSending, setIsSending] = useState(false);

  const handleDragOver = useCallback((e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); }, []);
  const handleDragLeave = useCallback((e: React.DragEvent) => { e.preventDefault(); setIsDragging(false); }, []);
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false);
    const f = Array.from(e.dataTransfer.files).find(f => f.type === 'application/pdf');
    if (f) {
      setFile(f);
      setStep('choose');
    }
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = Array.from(e.target.files ?? []).find(f => f.type === 'application/pdf');
    if (f) {
      setFile(f);
      setStep('choose');
    }
  };

  const handleAddSigner = () => {
    setSigners(prev => [...prev, { id: Math.random().toString(36).substr(2, 9), name: '', email: '' }]);
  };

  const handleRemoveSigner = (id: string) => {
    if (signers.length === 1) return;
    setSigners(prev => prev.filter(s => s.id !== id));
  };

  const handleSignerChange = (id: string, field: 'name' | 'email', value: string) => {
    setSigners(prev => prev.map(s => s.id === id ? { ...s, [field]: value } : s));
  };

  const handleSendRequests = (e: React.FormEvent) => {
    e.preventDefault();
    // Validate inputs
    const validSigners = signers.filter(s => s.name.trim() && s.email.trim());
    if (validSigners.length === 0) {
      alert("Please add at least one recipient with a name and email.");
      return;
    }
    setStep('several-edit');
  };

  const resetAll = () => {
    setFile(null);
    setStep('upload');
    setSigners([{ id: '1', name: '', email: '' }]);
    setSenderName('');
    setCustomMessage('');
  };

  // Loader while sending e-signatures in the background
  if (isSending) {
    return (
      <div className="flex-grow flex flex-col bg-slate-50 min-h-screen items-center justify-center p-6">
        <SEO title="Sending Signature Requests..." description="NajahiPro is preparing and sending secure e-signature request emails to all signers." />
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 shadow-xl p-8 flex flex-col items-center text-center">
          <div className="relative mb-6">
            <div className="w-16 h-16 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center">
              <Send className="w-5 h-5 text-indigo-600 animate-pulse" />
            </div>
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">Preparing Documents</h2>
          <p className="text-sm text-slate-500 max-w-xs">
            Securing PDF copy, setting up recipient workspaces, and dispatching invitation emails...
          </p>
        </div>
      </div>
    );
  }

  // Render Visual Editor if they choose "Only Me"
  if (step === 'only-me' && file) {
    return (
      <PDFVisualEditor 
        mode="sign" 
        initialFile={file} 
        onClose={resetAll}
      />
    );
  }

  // Render Visual Editor if they choose "Several People"
  if (step === 'several-edit' && file) {
    return (
      <PDFVisualEditor 
        mode="sign" 
        initialFile={file} 
        onClose={resetAll}
        isGroupSigning={true}
        signers={signers.filter(s => s.name.trim() && s.email.trim()).map((s, idx) => ({
          ...s,
          color: ['#ec4899', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6'][idx % 5]
        }))}
        onGroupSend={() => {
          setIsSending(true);
          setStep('success');
          setTimeout(() => {
            setIsSending(false);
          }, 1800);
        }}
      />
    );
  }

  return (
    <div className="flex-grow flex flex-col bg-[#f8fafc] min-h-screen">
      <SEO 
        title="Sign PDF Online Free - Fill & Sign PDFs" 
        description="E-sign documents yourself or request electronic signatures from multiple recipients online. Completely free, secure, and legally binding."
        canonical="/sign-pdf"
        keywords="sign pdf, digital signature, e-sign document, request signature, invite signers, online pdf signer"
      />

      {/* Header */}
      

      {/* Upload Step */}
      {step === 'upload' && (
        <main className="flex-grow flex flex-col items-center justify-center p-6">
          <div className="max-w-2xl w-full text-center">
            <h1 className="text-3xl md:text-5xl font-bold text-slate-900 mb-4 tracking-tight flex items-center justify-center gap-3">
              <PenTool className="w-8 h-8 md:w-12 md:h-12 text-blue-600" />
              Sign PDF Document
            </h1>
            <p className="text-lg text-slate-500 mb-10 max-w-lg mx-auto">
              Choose to sign the document yourself or send signature requests to colleagues, clients, or partners.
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
      )}

      {/* Choice Step (Only Me vs Several People) */}
      {step === 'choose' && file && (
        <main className="flex-grow flex flex-col items-center justify-center p-6">
          <div className="max-w-4xl w-full text-center">
            <h2 className="text-3xl font-extrabold text-slate-900 mb-2 tracking-tight">Who needs to sign this document?</h2>
            <p className="text-slate-500 mb-8 max-w-md mx-auto text-sm md:text-base">
              Select an option below to set up your electronic signature workflow for <span className="font-semibold text-slate-800">{file.name}</span>.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto">
              
              {/* Option A: Only Me */}
              <div 
                onClick={() => setStep('only-me')}
                className="group bg-white rounded-3xl border border-slate-200 hover:border-blue-500 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 p-8 cursor-pointer flex flex-col items-center text-center"
              >
                <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-6 group-hover:bg-blue-600 group-hover:text-white transition-all duration-300 shadow-sm">
                  <User className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2 group-hover:text-blue-600 transition-colors">Only Me</h3>
                <p className="text-sm text-slate-555 leading-relaxed mb-6">
                  I am the only signer. Draw, type, or upload your handwritten signature and place it directly on the document.
                </p>
                <span className="mt-auto text-sm font-bold text-blue-600 flex items-center gap-1 group-hover:gap-2 transition-all">
                  Sign document now <ChevronRight className="w-4 h-4" />
                </span>
              </div>

              {/* Option B: Several People */}
              <div 
                onClick={() => setStep('several')}
                className="group bg-white rounded-3xl border border-slate-200 hover:border-emerald-500 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 p-8 cursor-pointer flex flex-col items-center text-center"
              >
                <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-6 group-hover:bg-emerald-600 group-hover:text-white transition-all duration-300 shadow-sm">
                  <Users className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2 group-hover:text-emerald-600 transition-colors">Several People</h3>
                <p className="text-sm text-slate-555 leading-relaxed mb-6">
                  Request electronic signatures from other signers. Send secure emails to verify and gather signatures.
                </p>
                <span className="mt-auto text-sm font-bold text-emerald-600 flex items-center gap-1 group-hover:gap-2 transition-all">
                  Request signatures <ChevronRight className="w-4 h-4" />
                </span>
              </div>

            </div>

            <button 
              onClick={resetAll}
              className="mt-10 px-6 py-2 text-sm font-semibold text-slate-500 hover:text-slate-800 transition-colors"
            >
              Cancel and go back
            </button>
          </div>
        </main>
      )}

      {/* Invite Flow ("Several People") */}
      {step === 'several' && file && (
        <main className="flex-grow flex justify-center py-10 px-4 md:px-8">
          <div className="w-full max-w-3xl flex flex-col lg:flex-row gap-8 items-start">
            
            {/* Form */}
            <form onSubmit={handleSendRequests} className="flex-grow bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm flex flex-col gap-6 w-full">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                  <Users className="w-6 h-6 text-emerald-600" />
                  Request Signatures
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Add recipients who need to sign <span className="font-semibold text-slate-700">{file.name}</span>.
                </p>
              </div>

              {/* Signers list */}
              <div className="flex flex-col gap-4">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Recipients</span>
                {signers.map((signer, index) => (
                  <div key={signer.id} className="flex gap-3 items-end">
                    <div className="flex-grow grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-150 relative">
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-bold text-slate-655">Signer Name</label>
                        <input 
                          type="text" 
                          required
                          value={signer.name}
                          onChange={(e) => handleSignerChange(signer.id, 'name', e.target.value)}
                          placeholder="e.g. John Doe"
                          className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-bold text-slate-655">Signer Email</label>
                        <input 
                          type="email" 
                          required
                          value={signer.email}
                          onChange={(e) => handleSignerChange(signer.id, 'email', e.target.value)}
                          placeholder="john@example.com"
                          className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <span className="absolute -top-2.5 -left-2.5 w-6 h-6 rounded-full bg-slate-200 text-slate-600 text-[10px] font-extrabold flex items-center justify-center border-2 border-white shadow-sm">
                        {index + 1}
                      </span>
                    </div>

                    {signers.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveSigner(signer.id)}
                        className="p-3 bg-rose-50 text-rose-500 border border-rose-100 hover:bg-rose-100 rounded-xl transition-all"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                ))}

                <button
                  type="button"
                  onClick={handleAddSigner}
                  className="w-full py-2.5 border-2 border-dashed border-slate-250 hover:border-slate-400 text-slate-600 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all mt-1 bg-slate-50/20"
                >
                  <Plus className="w-4 h-4" /> Add Another Recipient
                </button>
              </div>

              {/* Sender & Custom Info */}
              <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-6">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-655">Your Name (Sender)</label>
                  <input 
                    type="text" 
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="e.g. Jane Smith"
                    className="px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-655">Custom Message (Optional)</label>
                  <textarea 
                    value={customMessage}
                    onChange={(e) => setCustomMessage(e.target.value)}
                    rows={3}
                    placeholder="Please review and e-sign this document."
                    className="px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 resize-none"
                  />
                </div>
              </div>

              {/* Submit */}
              <div className="border-t border-slate-100 pt-6 flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep('choose')}
                  className="px-5 py-3 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-xl text-sm transition-all"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={isSending}
                  className="flex-grow py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-350 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-all shadow-md"
                >
                  {isSending ? (
                    <>Sending Requests...</>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      Send Signature Request
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Sidebar file info */}
            <div className="w-full lg:w-72 shrink-0 flex flex-col gap-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col gap-4">
                <h4 className="font-bold text-slate-900 border-b border-slate-100 pb-2.5 text-sm flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-blue-600" />
                  Document Details
                </h4>
                <div className="text-xs text-slate-600 flex flex-col gap-1">
                  <span className="font-semibold text-slate-800 break-all">{file.name}</span>
                  <span>Size: {(file.size / 1024 / 1024).toFixed(2)} MB</span>
                </div>
              </div>

              <div className="bg-emerald-50/50 rounded-2xl border border-emerald-100/50 p-6">
                <h4 className="font-bold text-emerald-950 mb-2 text-sm flex items-center gap-1.5">
                  <Mail className="w-4 h-4 text-emerald-600" />
                  Email Invitations
                </h4>
                <p className="text-xs text-emerald-700/80 leading-relaxed font-medium">
                  We send unique, secure signing links to each recipient. They can sign using any smartphone or computer. No NajahiPro account is required.
                </p>
              </div>
            </div>

          </div>
        </main>
      )}

      {/* Success Flow */}
      {step === 'success' && file && (
        <main className="flex-grow flex flex-col items-center justify-center p-6">
          <div className="w-full max-w-xl bg-white rounded-3xl border border-slate-200 shadow-xl p-8 flex flex-col items-center text-center">
            <CheckCircle2 className="w-20 h-20 text-emerald-500 mb-6" />
            <h2 className="text-2xl font-extrabold text-slate-900 mb-3">Requests Sent!</h2>
            <p className="text-slate-555 mb-8 leading-relaxed text-sm md:text-base">
              The signature requests for <span className="font-semibold text-slate-800">{file.name}</span> have been sent successfully to your recipients:
            </p>

            <div className="w-full flex flex-col gap-2 mb-8 text-left max-h-[180px] overflow-y-auto pr-1">
              {signers.filter(s => s.name && s.email).map((s) => (
                <div key={s.id} className="p-3 bg-slate-50 border border-slate-150 rounded-xl flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                  <span className="text-xs font-semibold text-slate-700">{s.name}</span>
                  <span className="text-xs text-slate-400">({s.email})</span>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-3 w-full">
              <button
                onClick={resetAll}
                className="flex-1 py-3.5 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-xl text-sm transition-all"
              >
                Return to Start
              </button>
              <Link
                href="/sign-pdf/recipient"
                className="flex-1 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-sm transition-all shadow-md flex items-center justify-center gap-1.5"
              >
                View Recipient Sign page <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </main>
      )}

    </div>
  );
}
