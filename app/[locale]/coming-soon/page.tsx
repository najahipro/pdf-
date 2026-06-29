"use client";

import React from 'react';
import Link from 'next/link';
import { Hammer, ArrowLeft } from 'lucide-react';

export default function ComingSoonPage() {
  return (
    <div className="flex-grow flex flex-col items-center bg-[#fdfdfc] min-h-screen">
      

      <main className="w-full flex flex-col items-center justify-center flex-grow px-4 md:px-8 py-20">
        <div className="bg-blue-50 w-24 h-24 rounded-full flex items-center justify-center mb-8 shadow-sm">
          <Hammer className="w-12 h-12 text-blue-600" />
        </div>
        
        <h1 className="text-4xl md:text-5xl font-bold text-slate-900 mb-6 tracking-tight text-center">
          Tool in Development
        </h1>
        
        <p className="text-lg md:text-xl text-slate-500 mb-10 text-center max-w-2xl leading-relaxed">
          We are currently building this tool to ensure it meets our strict standards for speed, precision, and absolute data privacy. It will be available very soon!
        </p>
        
        <Link 
          href="/"
          className="bg-slate-900 hover:bg-slate-800 text-white text-lg font-semibold py-4 px-10 rounded-2xl shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
        >
          Explore Available Tools
        </Link>
      </main>
    </div>
  );
}
