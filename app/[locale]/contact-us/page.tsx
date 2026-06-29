"use client";

import React, { useState } from 'react';
import { Link } from '@/i18n/routing';
import { ArrowLeft, Mail, MapPin, Send } from 'lucide-react';

export default function ContactUsPage() {
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success'>('idle');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('submitting');
    setTimeout(() => {
      setStatus('success');
    }, 1500);
  };

  return (
    <div className="flex-grow flex flex-col items-center bg-[#fdfdfc] min-h-screen">
      <main className="w-full max-w-5xl px-4 md:px-8 py-16 md:py-24">
        <div className="mb-8">
          <Link href="/" className="inline-flex items-center text-sm font-medium text-blue-600 hover:text-blue-700 transition-colors">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Link>
        </div>
        
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h1 className="text-3xl md:text-5xl font-bold text-slate-900 mb-6 tracking-tight">Contact Us</h1>
          <p className="text-lg text-slate-500">
            Have a question about our tools, enterprise licensing, or privacy policies? We're here to help.
          </p>
        </div>
        
        <div className="grid md:grid-cols-5 gap-12 lg:gap-20">
          
          <div className="md:col-span-2 space-y-10">
            <div>
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center">
                  <Mail className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-slate-900">Email Support</h3>
              </div>
              <p className="text-slate-600 mb-2">Our team typically replies within 24 hours.</p>
              <a href="mailto:support@najhipro.com" className="text-lg font-semibold text-blue-600 hover:underline">
                support@najhipro.com
              </a>
            </div>

            <div>
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center">
                  <MapPin className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-slate-900">Corporate Office</h3>
              </div>
              <p className="text-slate-600 leading-relaxed">
                najhi pro Ltd.<br/>
                Twin Center, Tower A<br/>
                Casablanca, 20100<br/>
                Morocco
              </p>
            </div>
          </div>

          <div className="md:col-span-3 bg-white border border-slate-200 rounded-3xl p-8 shadow-sm">
            {status === 'success' ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-10">
                <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-6">
                  <Send className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-bold text-slate-900 mb-2">Message Sent!</h3>
                <p className="text-slate-500">We've received your inquiry and will get back to you shortly.</p>
                <button 
                  onClick={() => setStatus('idle')}
                  className="mt-8 text-blue-600 font-semibold hover:underline"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label htmlFor="name" className="block text-sm font-semibold text-slate-700 mb-2">Full Name</label>
                  <input required type="text" id="name" className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all" placeholder="John Doe" />
                </div>
                <div>
                  <label htmlFor="email" className="block text-sm font-semibold text-slate-700 mb-2">Email Address</label>
                  <input required type="email" id="email" className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all" placeholder="john@example.com" />
                </div>
                <div>
                  <label htmlFor="message" className="block text-sm font-semibold text-slate-700 mb-2">Your Message</label>
                  <textarea required id="message" rows={5} className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none" placeholder="How can we help you?"></textarea>
                </div>
                <button 
                  disabled={status === 'submitting'}
                  type="submit" 
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-4 rounded-xl shadow-lg transition-all duration-300 flex justify-center items-center gap-2 disabled:opacity-70"
                >
                  {status === 'submitting' ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            )}
          </div>
          
        </div>
      </main>
    </div>
  );
}
