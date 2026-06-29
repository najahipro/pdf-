import Link from 'next/link';
import { ShieldCheck, Cloud, Zap, ArrowLeft, FileText } from 'lucide-react';

export default function TermsOfServicePage() {
  return (
    <div className="flex-grow flex flex-col items-center bg-[#fdfdfc] min-h-screen">
      
      {/* Header */}
      

      {/* Main Content */}
      <main className="w-full flex flex-col items-center flex-grow pt-16 pb-24 px-4 md:px-8">
        <div className="w-full max-w-4xl bg-white border border-slate-200 rounded-3xl p-8 md:p-16 shadow-sm text-left">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 flex-shrink-0">
              <FileText className="w-6 h-6" />
            </div>
            <h1 className="text-3xl md:text-5xl font-bold text-slate-900 tracking-tight">Terms of Service</h1>
          </div>

          <div className="prose prose-slate prose-lg max-w-none text-slate-600">
            <p className="lead text-xl text-slate-700 font-medium mb-8">
              Effective Date: {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            </p>

            <h2 className="text-2xl font-bold text-slate-900 mt-12 mb-4 border-b border-slate-100 pb-2">1. Acceptance of Terms</h2>
            <p className="mb-6 leading-relaxed">
              By accessing and using najhi pro's suite of utility tools, you agree to comply with and be bound by these Terms of Service. If you disagree with any part of these terms, you may not access our services.
            </p>

            <h2 className="text-2xl font-bold text-slate-900 mt-12 mb-4 border-b border-slate-100 pb-2">2. Why Choose najhi pro for Your Document Workflows?</h2>
            <p className="mb-6 leading-relaxed">
              In today's fast-paced digital environment, efficiency and reliability are paramount. najhi pro was engineered from the ground up to provide a completely seamless, premium user experience that surpasses traditional, clunky desktop software. Our interface is designed to be highly intuitive, meaning you can convert, compress, and organize complex PDF documents within seconds—without ever reading a manual or enduring steep learning curves.
            </p>
            <p className="mb-6 leading-relaxed">
              We leverage an advanced, horizontally scalable Node.js microservices architecture that guarantees blazing fast processing speeds. Complex operations—such as splitting a massive document or converting high-resolution CAD exports into PDFs—are executed on our powerful remote servers. This offloads the heavy computing burden from your local machine, preserving your battery life and keeping your device fast and responsive.
            </p>

            <h2 className="text-2xl font-bold text-slate-900 mt-12 mb-4 border-b border-slate-100 pb-2">3. Cross-Device Compatibility & Accessibility</h2>
            <p className="mb-6 leading-relaxed">
              True cross-device compatibility is a core pillar of our platform. Because najhi pro is a fully cloud-native application, there is absolutely no software to install or maintain. Whether you are using a high-powered Windows workstation in the office, a Mac at home, or an iOS or Android smartphone on the go, our suite of tools is instantly accessible through any modern web browser.
            </p>
            
            <div className="grid sm:grid-cols-2 gap-6 my-8">
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6">
                <Cloud className="w-8 h-8 text-blue-600 mb-3" />
                <h4 className="text-lg font-semibold text-slate-900 mb-1">Cloud-Native</h4>
                <p className="text-sm text-slate-500">Access your tools from any browser without downloading heavy executables.</p>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6">
                <Zap className="w-8 h-8 text-blue-600 mb-3" />
                <h4 className="text-lg font-semibold text-slate-900 mb-1">High Performance</h4>
                <p className="text-sm text-slate-500">Our Node.js memory-optimized backend processes gigabytes of data rapidly.</p>
              </div>
            </div>

            <h2 className="text-2xl font-bold text-slate-900 mt-12 mb-4 border-b border-slate-100 pb-2">4. User Responsibilities</h2>
            <p className="mb-6 leading-relaxed">
              You agree to use our services only for lawful purposes. You must not use our tools to process, generate, or distribute any material that is illegal, defamatory, or infringes on the intellectual property rights of others. We reserve the right to refuse service or terminate access for any user found violating these terms.
            </p>

            <h2 className="text-2xl font-bold text-slate-900 mt-12 mb-4 border-b border-slate-100 pb-2">5. Service Availability and Limits</h2>
            <p className="mb-6 leading-relaxed">
              While we strive for 99.9% uptime, najhi pro is provided "as is" and "as available". We reserve the right to modify, suspend, or discontinue the service at any time. We also impose standard file size limits (e.g., 50MB for PDFs) to ensure fair usage across our infrastructure.
            </p>

          </div>
        </div>
      </main>


    </div>
  );
}
