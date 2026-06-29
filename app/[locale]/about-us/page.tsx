import React from 'react';
import { Link } from '@/i18n/routing';
import { ArrowLeft } from 'lucide-react';

export const metadata = {
  title: 'About Us - najhi pro',
  description: 'Learn more about najhi pro and our mission to simplify your digital tasks.',
};

export default function AboutUsPage() {
  return (
    <div className="flex-grow flex flex-col items-center bg-[#fdfdfc] min-h-screen">
      
      {/* Header */}
      

      {/* Main Content */}
      <main className="w-full max-w-4xl px-4 md:px-8 py-16 md:py-24">
        <h1 className="text-3xl md:text-5xl font-bold text-slate-900 mb-10 tracking-tight">About Us</h1>
        
        <div className="text-slate-600 space-y-6 leading-relaxed text-base md:text-lg">
          <p>
            Our passion is to bring a little smile to our visitors each and every day by making their digital tasks easier! Daily, we strive to provide the most reliable, fast, and secure document conversion and productivity tools on the internet.
          </p>
          <p>
            We are headquartered in Casablanca, Morocco, and have a dedicated team working to bring you seamless, high-quality, and engaging digital solutions. 
          </p>
          <p>
            We believe that managing your documents shouldn't be a hassle. Whether you are converting, editing, or optimizing your files, our goal is to save you time and boost your daily productivity.
          </p>
          <p>
            If you have enjoyed using any of our tools, we invite you to share them with your friends and colleagues to help brighten their day and simplify their workflow.
          </p>
          <p className="font-semibold text-slate-900 pt-4">
            Enjoy!
          </p>
        </div>
      </main>
      

      
    </div>
  );
}
