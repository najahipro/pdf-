import React from 'react';
import { Link } from '@/i18n/routing';
import { ArrowLeft } from 'lucide-react';

export const metadata = {
  title: 'Privacy Policy - najhi pro',
  description: 'Privacy Policy and Cookie Policy for najhi pro file conversion utility.',
};

export default function PrivacyPolicyPage() {
  return (
    <div className="flex-grow flex flex-col items-center bg-[#fdfdfc] min-h-screen">
      
      {/* Header */}
      

      {/* Main Content */}
      <main className="w-full max-w-4xl px-4 md:px-8 py-16 md:py-24">
        <h1 className="text-3xl md:text-5xl font-bold text-slate-900 mb-10 tracking-tight">Privacy Policy</h1>
        
        <div className="text-slate-600 space-y-10 leading-relaxed text-base md:text-lg">
          
          <section>
            <p className="mb-4">
              At najhi pro, we take your privacy and the security of your documents extremely seriously. This Privacy Policy outlines how we collect, use, and protect your information when you use our web-based file conversion and utility services.
            </p>
            <p>
              By accessing or using our platform, you consent to the data practices described in this policy.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">1. Document Security & Data Processing</h2>
            <p className="mb-4">
              Our core infrastructure is designed around the principle of stateless file processing to guarantee the absolute security and confidentiality of your sensitive documents.
            </p>
            <ul className="list-disc pl-6 space-y-3">
              <li><strong>End-to-End Encryption:</strong> All file transfers to and from our servers are secured using industry-standard 256-bit TLS/SSL encryption.</li>
              <li><strong>Zero Human Interaction:</strong> Your uploaded files are processed entirely by automated algorithms. No human being ever views, reads, or analyzes the content of your documents.</li>
              <li><strong>Automatic Deletion:</strong> Files are processed strictly in-memory or securely temporarily cached. We guarantee that all uploaded documents and their processed outputs are completely and permanently deleted from our servers automatically within 2 hours of processing. We do not maintain any backups or archives of your personal files.</li>
              <li><strong>No Data Mining:</strong> We do not extract, sell, or utilize the data contained within your PDFs for any purpose whatsoever.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">2. Third-Party Advertising & Cookies</h2>
            <p className="mb-4">
              To support the maintenance and ongoing development of our free utility, najhi pro utilizes third-party advertising networks, including Google AdSense. 
            </p>
            <ul className="list-disc pl-6 space-y-3">
              <li>Third-party vendors, including Google, use cookies to serve ads based on a user&apos;s prior visits to our website or other websites.</li>
              <li>Google&apos;s use of advertising cookies enables it and its partners to serve ads to our users based on their visit to our sites and/or other sites on the Internet.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">3. Opting Out of Personalized Advertising</h2>
            <p className="mb-4">
              We respect your right to control the advertisements you see. You have the ability to opt out of tailored and personalized advertising tracking:
            </p>
            <ul className="list-disc pl-6 space-y-3">
              <li>You may opt out of personalized advertising by visiting your <a href="https://myadcenter.google.com/" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Google Ads Settings</a>.</li>
              <li>Alternatively, you can opt out of a third-party vendor&apos;s use of cookies for personalized advertising by visiting <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">www.aboutads.info</a>.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">4. Standard Analytics & Log Data</h2>
            <p className="mb-4">
              Like most standard web servers, we use log files and analytical tools (such as Google Analytics) to improve our service. This includes internet protocol (IP) addresses, browser type, internet service provider (ISP), referring/exit pages, platform type, date/time stamp, and number of clicks. This data is entirely aggregated and is not linked to personally identifiable information.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">5. Updates to This Policy</h2>
            <p className="mb-4">
              We reserve the right to update this Privacy Policy at any time to reflect changes in our practices or for operational, legal, or regulatory reasons. We encourage you to periodically review this page for the latest information on our privacy practices.
            </p>
            <p>
              If you have any questions or concerns regarding our privacy policies or document security, please feel free to contact our support team.
            </p>
          </section>
        </div>
      </main>
      

      
    </div>
  );
}
