import React from 'react';
import { Link } from '@/i18n/routing';
import { ArrowLeft } from 'lucide-react';

export const metadata = {
  title: 'Terms of Use - najhi pro',
  description: 'Terms of Use and Conditions for najhi pro file conversion utility.',
};

export default function TermsOfUsePage() {
  return (
    <div className="flex-grow flex flex-col items-center bg-[#fdfdfc] min-h-screen">
      
      {/* Header */}
      

      {/* Main Content */}
      <main className="w-full max-w-4xl px-4 md:px-8 py-16 md:py-24">
        <h1 className="text-3xl md:text-5xl font-bold text-slate-900 mb-10 tracking-tight">Terms of Use</h1>
        
        <div className="text-slate-600 space-y-6 leading-relaxed text-base md:text-lg">
          
          <p>
            By accessing this web site, you are agreeing to be bound by these web site Terms and Conditions of Use, all applicable laws and regulations, and agree that you are responsible for compliance with any applicable local laws. If you do not agree with any of these terms, you are prohibited from using or accessing this site. The materials contained in this web site are protected by applicable copyright and trade mark law.
          </p>

          <h2 className="text-2xl font-bold text-slate-900 mt-12 mb-4">Intellectual Property Rights</h2>
          <p>
            All copyrights, trademarks, patents and other intellectual property rights in and on our website and all content and software located on the site shall remain the sole property of our company or its licensors. The use of our trademarks, content and intellectual property is forbidden without the express written consent from the owner of this website.
          </p>

          <p className="font-semibold text-slate-800 mt-6">You must not:</p>
          <ul className="list-disc pl-6 space-y-2">
            <li>Republish material from our website without prior written consent.</li>
            <li>Sell or rent material from our website.</li>
            <li>Reproduce, duplicate, create derivative, copy or otherwise exploit material on our website for any purpose.</li>
            <li>Redistribute any content from our website, including onto another website.</li>
          </ul>

          <h2 className="text-2xl font-bold text-slate-900 mt-12 mb-4">Acceptable Use</h2>
          <p>
            You agree to use our website only for lawful purposes, and in a way that does not infringe the rights of, restrict or inhibit anyone else’s use and enjoyment of the website. Prohibited behavior includes harassing or causing distress or inconvenience to any other user, transmitting obscene or offensive content or disrupting the normal flow of dialogue within our website.
          </p>
          <p>
            You must not use our website to send unsolicited commercial communications.
          </p>
          <p>
            You must not use the content on our website for any marketing related purpose without our express written consent.
          </p>

          <h2 className="text-2xl font-bold text-slate-900 mt-12 mb-4">Restricted Access</h2>
          <p>
            We may in the future need to restrict access to parts (or all) of our website and reserve full rights to do so. If, at any point, we provide you with a username and password for you to access restricted areas of our website, you must ensure that both your username and password are kept confidential.
          </p>

          <h2 className="text-2xl font-bold text-slate-900 mt-12 mb-4">Revisions</h2>
          <p>
            The owner of this website may change these terms from time to time and so you should check these terms regularly. Your continued use of our website will be deemed acceptance of the updated or amended terms. If you do not agree to the changes, you should cease using our website immediately.
          </p>
          <p>
            If any of these terms are determined to be illegal, invalid or otherwise unenforceable, it shall be severed and deleted from these terms and the remaining terms shall survive and continue to be binding and enforceable.
          </p>

          <h2 className="text-2xl font-bold text-slate-900 mt-12 mb-4">Limitation of Liability</h2>
          <p className="uppercase text-sm leading-relaxed">
            THE MATERIALS AT THIS SITE ARE PROVIDED “AS IS” WITHOUT ANY EXPRESS OR IMPLIED WARRANTY OF ANY KIND INCLUDING WARRANTIES OF MERCHANTABILITY, NONINFRINGEMENT OF INTELLECTUAL PROPERTY, OR FITNESS FOR ANY PARTICULAR PURPOSE. IN NO EVENT SHALL THE OWNER OF THIS WEBSITE OR ITS AGENTS OR OFFICERS BE LIABLE FOR ANY DAMAGES WHATSOEVER (INCLUDING, WITHOUT LIMITATION, DAMAGES FOR LOSS OF PROFITS, BUSINESS INTERRUPTION, LOSS OF INFORMATION, INJURY OR DEATH) ARISING OUT OF THE USE OF OR INABILITY TO USE THE MATERIALS, EVEN IF THE OWNER OF THIS WEBSITE HAS BEEN ADVISED OF THE POSSIBILITY OF SUCH LOSS OR DAMAGES.
          </p>
        </div>
      </main>
      

      
    </div>
  );
}
