import React from 'react';
import { Link } from '@/i18n/routing';
import { ArrowLeft } from 'lucide-react';

export const metadata = {
  title: 'GDPR Compliance - najhi pro',
  description: 'Our commitment to the General Data Protection Regulation (GDPR).',
};

export default function GDPRCompliancePage() {
  return (
    <div className="flex-grow flex flex-col items-center bg-[#fdfdfc] min-h-screen">
      <main className="w-full max-w-4xl px-4 md:px-8 py-16 md:py-24">
        <div className="mb-8">
          <Link href="/" className="inline-flex items-center text-sm font-medium text-blue-600 hover:text-blue-700 transition-colors">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Link>
        </div>
        <h1 className="text-3xl md:text-5xl font-bold text-slate-900 mb-10 tracking-tight">GDPR Compliance</h1>
        
        <div className="text-slate-600 space-y-8 leading-relaxed text-base md:text-lg">
          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Our Commitment</h2>
            <p>
              At najhi pro, we are fully committed to complying with the General Data Protection Regulation (GDPR) to protect the privacy and fundamental rights of our European users. We have engineered our architecture from the ground up to minimize data collection and maximize data security.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Ephemeral Document Processing</h2>
            <p className="mb-4">
              As a file utility platform, the nature of our service requires you to upload documents. We handle this data with strict ephemeral processing rules:
            </p>
            <ul className="list-disc pl-6 space-y-3">
              <li><strong>Zero Human Access:</strong> Uploaded files (PDFs, Images, etc.) are processed strictly by our automated backend architecture. They are never viewed or read by human eyes.</li>
              <li><strong>Automatic Deletion:</strong> Files are stored temporarily in isolated memory environments solely for the purpose of processing. All original uploads and processed outputs are automatically and permanently deleted from our servers within 2 hours.</li>
              <li><strong>No Archiving:</strong> We do not keep backups, logs, or archives of user files. Once deleted, they are unrecoverable.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Your Rights Under GDPR</h2>
            <p className="mb-4">
              Under the GDPR, you possess several rights regarding your personal data:
            </p>
            <ul className="list-disc pl-6 space-y-3">
              <li><strong>Right to Access:</strong> You can request copies of your personal data.</li>
              <li><strong>Right to Rectification:</strong> You can request correction of any information you believe is inaccurate.</li>
              <li><strong>Right to Erasure (Right to be Forgotten):</strong> You have the right to request that we erase your personal data, under certain conditions. Note that since we auto-delete all files within 2 hours, this is fundamentally built into our platform.</li>
              <li><strong>Right to Restrict Processing:</strong> You can request that we restrict the processing of your personal data.</li>
              <li><strong>Right to Object to Processing:</strong> You can object to our processing of your personal data.</li>
              <li><strong>Right to Data Portability:</strong> You can request that we transfer the data that we have collected to another organization, or directly to you.</li>
            </ul>
          </section>
        </div>
      </main>
    </div>
  );
}
