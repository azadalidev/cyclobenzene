import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Loader2, Search, Sparkles } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import TrackingResultCard from '../components/TrackingResultCard';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function TrackPage() {
  const [searchParams] = useSearchParams();
  const { isAuthenticated, user, updateUserState } = useAuth();
  const [input, setInput] = useState(searchParams.get('numbers') || '');
  const [courierSlug, setCourierSlug] = useState('');
  const [couriers, setCouriers] = useState([]);
  const [detectionHint, setDetectionHint] = useState(null);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/couriers')
      .then(({ data }) => setCouriers(data.couriers || []))
      .catch(() => {});
  }, []);

  // Auto-detect courier when a single tracking number is typed
  useEffect(() => {
    const trimmed = input.trim();
    if (!trimmed || /[\n,;]/.test(trimmed) || trimmed.length < 7) {
      setDetectionHint(null);
      return;
    }
    const timer = setTimeout(() => {
      api
        .get('/track/detect', { params: { trackingNumber: trimmed } })
        .then(({ data }) => setDetectionHint(data.detection))
        .catch(() => setDetectionHint(null));
    }, 300);
    return () => clearTimeout(timer);
  }, [input]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim()) {
      setError('Please enter one or more tracking numbers.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/track', {
        trackingNumbers: input,
        courierSlug,
      });
      setResults(data.results || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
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
      // Ignore
    }
  };

  const savedSet = new Set(
    (user?.savedTrackingNumbers || []).map((s) => s.trackingNumber)
  );

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0b182d]">
            Track International Shipments
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Enter up to 20 tracking numbers at once. Courier detection runs automatically, or pick
            your carrier below.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
        >
          <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
            Tracking Number(s)
          </label>
          <textarea
            rows={3}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Paste one per line or comma-separated (e.g. TRK-DEMO-1001, TRK-DEMO-2002, RR123456789GB)"
            className="mt-2 w-full rounded-lg border border-slate-300 bg-slate-50/40 px-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder:font-sans focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/15"
          />

          {detectionHint?.primaryMatch && (
            <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50/70 px-3 py-2 text-xs text-blue-900">
              <Sparkles className="h-3.5 w-3.5 text-blue-700" />
              <span>
                Suggested courier: <strong>{detectionHint.primaryMatch.name}</strong> —{' '}
                {detectionHint.primaryMatch.note}
              </span>
            </div>
          )}

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <select
              value={courierSlug}
              onChange={(e) => setCourierSlug(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 focus:border-blue-600 focus:outline-none sm:w-72"
            >
              <option value="">Auto-detect courier</option>
              {couriers.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              {loading ? 'Searching...' : 'Track Shipments'}
            </button>
          </div>

          {error && (
            <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-sm text-red-700">
              {error}
            </p>
          )}
        </form>

        <div className="mt-8 space-y-5">
          {results.map((item) => (
            <TrackingResultCard
              key={item.trackingNumber}
              item={item}
              onSave={isAuthenticated ? handleSave : undefined}
              isSaved={savedSet.has(item.trackingNumber)}
            />
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
