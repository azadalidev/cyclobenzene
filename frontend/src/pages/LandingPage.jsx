import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  FileSpreadsheet,
  Globe2,
  Layers,
  Loader2,
  PackageCheck,
  Search,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import TrackingResultCard from '../components/TrackingResultCard';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';

const DEMO_SAMPLES = [
  { code: 'TRK-DEMO-1001', label: 'DHL Express (DE → US)' },
  { code: 'TRK-DEMO-2002', label: 'FedEx (Delivered)' },
  { code: 'TRK-DEMO-3003', label: 'UPS (Customs Hold)' },
  { code: 'RR123456789GB', label: 'Royal Mail (UPU S10)' },
];

const FALLBACK_COURIERS = [
  { name: 'DHL Express', slug: 'dhl-express', supportedRegions: ['Global', 'Europe', 'Americas'] },
  { name: 'FedEx', slug: 'fedex', supportedRegions: ['Global', 'North America', 'Asia'] },
  { name: 'UPS', slug: 'ups', supportedRegions: ['Global', 'North America', 'Europe'] },
  { name: 'USPS', slug: 'usps', supportedRegions: ['North America', 'Global'] },
  { name: 'Royal Mail', slug: 'royal-mail', supportedRegions: ['United Kingdom', 'Global'] },
  { name: 'Aramex', slug: 'aramex', supportedRegions: ['Middle East', 'Asia', 'Europe'] },
  { name: 'SF Express', slug: 'sf-express', supportedRegions: ['Asia-Pacific', 'Global'] },
  { name: 'Maersk', slug: 'maersk', supportedRegions: ['Global Ocean Freight'] },
];

const FAQ_ITEMS = [
  {
    q: 'Can I track multiple shipments from different couriers at the same time?',
    a: 'Yes. Enter one or multiple tracking numbers separated by commas or new lines. Trackora identifies supported carrier formats automatically or lets you choose a courier manually. For larger lists, upload a CSV file inside Bulk Tracking.',
  },
  {
    q: 'How does Trackora connect to international couriers?',
    a: 'Trackora uses a modular tracking service layer supporting AfterShip, EasyPost, and direct carrier APIs (DHL, FedEx, UPS). When no live provider key is configured yet, sample tracking numbers return clearly labeled demonstration data — live and demo data are never mixed.',
  },
  {
    q: 'Does Trackora generate tracking numbers?',
    a: 'Only through authorized shipping integrations such as EasyPost or connected carrier booking APIs. Trackora never fabricates synthetic tracking numbers that imitate real carrier numbers.',
  },
  {
    q: 'How does Geo-Matched Tracking work?',
    a: 'Trackora determines origin and destination countries from carrier scan checkpoints and shipment address records, plus documented standards such as UPU S10 postal suffixes. It never guesses countries from carrier formats that do not encode location data.',
  },
  {
    q: 'Can my operations team export tracking reports?',
    a: 'Yes. Signed-in users can save shipments to their dashboard, process CSV batches in the background, and export structured status tables to CSV with one click.',
  },
];

export default function LandingPage() {
  const { isAuthenticated, user, updateUserState } = useAuth();
  const [input, setInput] = useState('');
  const [courierSlug, setCourierSlug] = useState('');
  const [couriers, setCouriers] = useState(FALLBACK_COURIERS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState([]);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    api
      .get('/couriers?popular=true')
      .then(({ data }) => {
        if (data.couriers?.length) setCouriers(data.couriers);
      })
      .catch(() => {});
  }, []);

  const handleTrack = async (e, overrideInput) => {
    if (e) e.preventDefault();
    const raw = overrideInput !== undefined ? overrideInput : input;
    if (!raw.trim()) {
      setError('Enter at least one tracking number to search.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/track', {
        trackingNumbers: raw,
        courierSlug,
      });
      setResults(data.results || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to fetch tracking details right now.'));
    } finally {
      setLoading(false);
    }
  };

  const handleTrySample = (code) => {
    setInput(code);
    handleTrack(null, code);
  };

  const handleSave = async (item) => {
    if (!isAuthenticated) return;
    try {
      const { data } = await api.post('/auth/saved-tracking', {
        trackingNumber: item.trackingNumber,
        courierSlug: item.courierSlug,
      });
      updateUserState({ ...user, savedTrackingNumbers: data.savedTrackingNumbers });
    } catch {
      // Ignore duplicate save errors
    }
  };

  const savedSet = new Set(
    (user?.savedTrackingNumbers || []).map((s) => s.trackingNumber)
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />

      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-800">
              <Globe2 className="h-3.5 w-3.5" />
              Global Multi-Carrier Shipment Visibility
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#0b182d] sm:text-5xl">
              Track every international shipment in one calm workspace.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
              Check single or multiple tracking numbers across global couriers, run bulk CSV
              batches, and manage authorized shipments without clutter.
            </p>
          </div>

          {/* Search Box */}
          <form
            onSubmit={handleTrack}
            className="mx-auto mt-9 max-w-3xl rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
          >
            <label
              htmlFor="hero-tracking-input"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Tracking Number(s) — Enter one or multiple (comma or new line)
            </label>
            <textarea
              id="hero-tracking-input"
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="e.g. TRK-DEMO-1001, RR123456789GB or paste up to 20 numbers..."
              className="mt-2 w-full resize-none rounded-xl border border-slate-300 bg-slate-50/50 px-4 py-3 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />

            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-1 items-center gap-2">
                <select
                  value={courierSlug}
                  onChange={(e) => setCourierSlug(e.target.value)}
                  aria-label="Select courier manually"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 focus:border-blue-600 focus:outline-none sm:max-w-xs"
                >
                  <option value="">Auto-detect courier (recommended)</option>
                  {couriers.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Tracking...
                  </>
                ) : (
                  <>
                    <Search className="h-4 w-4" />
                    Track Shipment
                  </>
                )}
              </button>
            </div>

            {/* Quick Demonstration Samples */}
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3.5 text-xs">
              <span className="font-medium text-slate-500">Try sample IDs (Demo):</span>
              {DEMO_SAMPLES.map((s) => (
                <button
                  key={s.code}
                  type="button"
                  onClick={() => handleTrySample(s.code)}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800"
                >
                  {s.code}
                </button>
              ))}
            </div>

            {error && (
              <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-sm text-red-700">
                {error}
              </p>
            )}
          </form>

          {/* Instant Tracking Results */}
          {results.length > 0 && (
            <div className="mx-auto mt-8 max-w-3xl space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-800">
                  Tracking Results ({results.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setResults([])}
                  className="text-xs font-medium text-slate-500 hover:text-slate-800"
                >
                  Clear results
                </button>
              </div>
              {results.map((item) => (
                <TrackingResultCard
                  key={item.trackingNumber}
                  item={item}
                  onSave={isAuthenticated ? handleSave : undefined}
                  isSaved={savedSet.has(item.trackingNumber)}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Popular Couriers */}
      <section id="couriers" className="border-b border-slate-200 bg-slate-50 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[#0b182d]">
                Popular International Couriers
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Unified status normalization across express, postal, and freight networks.
              </p>
            </div>
            <Link
              to="/track"
              className="inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:text-blue-800"
            >
              Open multi-shipment tracker <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {couriers.slice(0, 8).map((c) => (
              <div
                key={c.slug}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-blue-300"
              >
                <div>
                  <p className="font-semibold text-slate-900">{c.name}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {(c.supportedRegions || ['Global']).slice(0, 2).join(' · ')}
                  </p>
                </div>
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-700">
                  {c.code || c.name.slice(0, 3).toUpperCase()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-b border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-[#0b182d]">How Trackora Works</h2>
            <p className="mt-2 text-sm text-slate-600">
              Straightforward logistics visibility built for operations teams, e-commerce sellers,
              and everyday recipients.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Enter or Upload Tracking IDs',
                desc: 'Paste one tracking number, enter up to 20 at once, or upload a CSV sheet for large operations batches.',
              },
              {
                step: '02',
                title: 'Automatic Carrier & Corridor Matching',
                desc: 'Trackora detects supported carrier formats, normalizes checkpoints, and resolves origin and destination corridors honestly.',
              },
              {
                step: '03',
                title: 'Monitor Exceptions & Export Reports',
                desc: 'Spot customs delays early, keep saved shipments organized in your dashboard, and export clean CSV summaries anytime.',
              },
            ].map((item) => (
              <div key={item.step} className="rounded-xl border border-slate-200 bg-slate-50/60 p-6">
                <span className="inline-block rounded-md bg-blue-700 px-2.5 py-1 text-xs font-semibold text-white">
                  Step {item.step}
                </span>
                <h3 className="mt-4 text-base font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Platform Features */}
      <section id="features" className="border-b border-slate-200 bg-slate-50 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-[#0b182d]">
              Built for Modern International Logistics
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Every module is engineered with clean REST APIs, modular courier adapters, and strict
              data transparency.
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: Truck,
                title: 'Multi-Provider Tracking Engine',
                desc: 'Ready for AfterShip, EasyPost, and Direct Courier APIs with clean fallback and transparent data source badges.',
              },
              {
                icon: FileSpreadsheet,
                title: 'Bulk CSV Tracking & Export',
                desc: 'Upload hundreds of tracking numbers, process them in background chunks with rate limiting, and export structured CSVs.',
              },
              {
                icon: PackageCheck,
                title: 'Authorized Shipment Creation',
                desc: 'Book shipments and retrieve official carrier tracking numbers strictly through authorized APIs — never fake numbers.',
              },
              {
                icon: Globe2,
                title: 'Geo-Matched Corridors',
                desc: 'Resolve origin and destination countries from real carrier scan events and documented UPU S10 postal rules.',
              },
              {
                icon: Layers,
                title: 'Operations Dashboard',
                desc: 'Track in-transit, delivered, and delayed volumes from one uncluttered dashboard with search and filtering.',
              },
              {
                icon: ShieldCheck,
                title: 'Enterprise Security & Admin Controls',
                desc: 'Encrypted backend provider keys, JWT authentication, rate limiting, request logging, and error monitoring.',
              },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="rounded-xl border border-slate-200 bg-white p-6">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-slate-900">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose Trackora */}
      <section className="border-b border-slate-200 bg-[#0b182d] py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Why teams choose Trackora
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
                Most tracking tools lock you into a single aggregator or hide when data is mocked.
                Trackora gives you a clean, honest foundation that starts lean and scales globally.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/register"
                  className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500"
                >
                  Create Free Account
                </Link>
                <Link
                  to="/track"
                  className="rounded-lg border border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:bg-slate-800"
                >
                  Try Live Tracker
                </Link>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {[
                {
                  title: 'Zero Fabricated Data',
                  desc: 'Live carrier responses and demonstration data are always clearly labeled.',
                },
                {
                  title: 'Provider-Agnostic',
                  desc: 'Plug in AfterShip, EasyPost, or direct DHL/FedEx/UPS credentials whenever ready.',
                },
                {
                  title: 'Low Infrastructure Cost',
                  desc: 'Built cleanly on React, Node.js, and MongoDB Atlas for affordable deployment.',
                },
                {
                  title: 'Human-First Interface',
                  desc: 'Simple tables, clear timelines, and readable status indicators without visual noise.',
                },
              ].map((point) => (
                <div
                  key={point.title}
                  className="rounded-xl border border-slate-800 bg-slate-900/60 p-5"
                >
                  <CheckCircle2 className="h-5 w-5 text-blue-400" />
                  <h3 className="mt-3 text-sm font-semibold text-white">{point.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{point.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="bg-white py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold tracking-tight text-[#0b182d]">
            Frequently Asked Questions
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Clear answers about carrier integrations, tracking accuracy, and bulk workflows.
          </p>

          <div className="mt-8 divide-y divide-slate-200 rounded-xl border border-slate-200">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="p-5">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-4 text-left"
                  >
                    <span className="text-sm font-semibold text-slate-900">{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-3 text-sm leading-relaxed text-slate-600">{item.a}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
