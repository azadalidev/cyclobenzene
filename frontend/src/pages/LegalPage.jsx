import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

const PAGES = {
  privacy: {
    title: 'Privacy Policy',
    updated: 'Effective 2026',
    sections: [
      {
        heading: 'Information We Process',
        body: 'Trackora stores account profile information, saved tracking numbers, and shipment metadata needed to provide shipment tracking, CSV exports, and authorized shipping workflows.',
      },
      {
        heading: 'API Credentials & Security',
        body: 'Third-party courier API credentials entered by administrators are encrypted on the backend server using AES-256-GCM and are never exposed to client browsers.',
      },
      {
        heading: 'Data Retention',
        body: 'Users may delete saved shipments from their dashboard at any time. Operational API logs are maintained strictly for reliability, security auditing, and error monitoring.',
      },
    ],
  },
  terms: {
    title: 'Terms of Service',
    updated: 'Effective 2026',
    sections: [
      {
        heading: 'Tracking Data Accuracy',
        body: 'Live shipment checkpoints originate from connected carriers or tracking providers (such as AfterShip or EasyPost). Demonstration data is explicitly labeled and must not be used for commercial fulfillment decisions.',
      },
      {
        heading: 'Authorized Shipment Creation',
        body: 'Official carrier tracking numbers and shipping labels may only be generated through authorized third-party shipping accounts configured on Trackora.',
      },
      {
        heading: 'Acceptable Use & Rate Limits',
        body: 'Bulk tracking endpoints are rate-limited to protect upstream courier integrations and maintain fair availability for all users.',
      },
    ],
  },
  contact: {
    title: 'Contact Trackora Support',
    updated: 'Global Logistics Support',
    sections: [
      {
        heading: 'Technical & Integration Inquiries',
        body: 'Email: support@trackora.io — Reach out for assistance configuring AfterShip, EasyPost, or direct DHL, FedEx, and UPS carrier accounts.',
      },
      {
        heading: 'Enterprise Onboarding',
        body: 'For high-volume bulk CSV processing, custom courier adapters, or dedicated MongoDB Atlas clusters, contact enterprise@trackora.io.',
      },
    ],
  },
};

export default function LegalPage({ type = 'privacy' }) {
  const content = PAGES[type] || PAGES.privacy;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-slate-200 bg-white p-7 sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
            {content.updated}
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#0b182d] sm:text-3xl">
            {content.title}
          </h1>

          <div className="mt-8 space-y-6">
            {content.sections.map((sec) => (
              <div key={sec.heading}>
                <h2 className="text-base font-semibold text-slate-900">{sec.heading}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{sec.body}</p>
              </div>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
