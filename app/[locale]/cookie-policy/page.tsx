import React from 'react';
import { Link } from '@/i18n/routing';
import { ArrowLeft } from 'lucide-react';

export const metadata = {
  title: 'Cookie Policy - najhi pro',
  description: 'Cookie Policy for najhi pro file conversion utility.',
};

export default function CookiePolicyPage() {
  return (
    <div className="flex-grow flex flex-col items-center bg-[#fdfdfc] min-h-screen">
      <main className="w-full max-w-4xl px-4 md:px-8 py-16 md:py-24">
        <div className="mb-8">
          <Link href="/" className="inline-flex items-center text-sm font-medium text-blue-600 hover:text-blue-700 transition-colors">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Link>
        </div>
        <h1 className="text-3xl md:text-5xl font-bold text-slate-900 mb-10 tracking-tight">Cookie Policy</h1>
        
        <div className="text-slate-600 space-y-8 leading-relaxed text-base md:text-lg">
          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">What Are Cookies?</h2>
            <p>
              Cookies are small text files that are placed on your computer or mobile device when you visit a website. They are widely used to make websites work more efficiently, as well as to provide reporting information and personalized experiences.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">How We Use Cookies</h2>
            <p className="mb-4">
              At najhi pro, we use cookies to ensure our platform functions correctly, to analyze our traffic, and to serve relevant advertisements. 
            </p>
            <ul className="list-disc pl-6 space-y-3">
              <li><strong>Essential Cookies:</strong> Required for the operation of our platform and strictly necessary to provide the services you have requested.</li>
              <li><strong>Analytics Cookies:</strong> Used to understand how visitors interact with our website, helping us improve user experience.</li>
              <li><strong>Advertising Cookies:</strong> Used to deliver ads that are relevant to you and your interests.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Third-Party Vendors and Google AdSense</h2>
            <p className="mb-4">
              We partner with third-party advertising networks, specifically Google AdSense, to display advertising on our website. This allows us to keep our tools 100% free for users.
            </p>
            <ul className="list-disc pl-6 space-y-3">
              <li><strong>Prior Visits:</strong> Third-party vendors, including Google, use cookies to serve ads based on your prior visits to our website or other websites.</li>
              <li><strong>Ad Serving:</strong> Google's use of advertising cookies enables it and its partners to serve ads to our users based on their visit to our sites and/or other sites on the Internet.</li>
              <li><strong>DoubleClick DART Cookie:</strong> Google may use the DoubleClick DART cookie to enable it to serve ads to you based on your visit to our site and other sites on the Internet.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">How to Manage or Disable Cookies</h2>
            <p className="mb-4">
              You have the right to decide whether to accept or reject cookies. You can exercise your cookie preferences by modifying the settings in your web browser. Since the means by which you can refuse cookies through your web browser controls vary from browser-to-browser, you should visit your browser's help menu for more information.
            </p>
            <p className="mb-4">
              To opt out of personalized advertising:
            </p>
            <ul className="list-disc pl-6 space-y-3">
              <li>You may opt out of Google's personalized advertising by visiting your <a href="https://myadcenter.google.com/" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Google Ads Settings</a>.</li>
              <li>You can opt out of a third-party vendor's use of cookies for personalized advertising by visiting <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">www.aboutads.info</a>.</li>
            </ul>
          </section>
        </div>
      </main>
    </div>
  );
}
