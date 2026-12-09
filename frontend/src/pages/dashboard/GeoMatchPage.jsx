import { useEffect, useState } from 'react';
import { ArrowRight, Globe2, Info, Loader2, Search } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';

export default function GeoMatchPage() {
  const [countries, setCountries] = useState([]);
  const [trackingNumber, setTrackingNumber] = useState('RR123456789GB');
  const [originCountryCode, setOriginCountryCode] = useState('');
  const [destinationCountryCode, setDestinationCountryCode] = useState('AU');
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/geo/countries')
      .then(({ data }) => setCountries(data.countries || []))
      .catch(() => {});
  }, []);

  const handleAnalyze = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/geo/analyze', {
        trackingNumber,
        originCountryCode,
        destinationCountryCode,
      });
      setAnalysis(data.analysis);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0b182d]">
          Geo-Matched Corridors & Carrier Suggestions
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Match international routes and supported couriers using shipment country metadata and
          documented carrier standards (such as UPU S10 postal country suffixes).
        </p>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-blue-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
        <span>
          <strong>Data Integrity Policy:</strong> Trackora never assumes origin or destination
          countries solely from a tracking number format unless documented standards explicitly
          encode it (e.g. UPU S10 international postal numbers ending in an ISO country code like{' '}
          <code className="font-mono">RR123456789GB</code>).
        </span>
      </div>

      <form
        onSubmit={handleAnalyze}
        className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-slate-600">
              Tracking Number (optional)
            </label>
            <input
              value={trackingNumber}
              onChange={(e) => setTrackingNumber(e.target.value)}
              placeholder="e.g. RR123456789GB or 1Z..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600">
              Origin Country (optional)
            </label>
            <select
              value={originCountryCode}
              onChange={(e) => setOriginCountryCode(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Auto from shipment / UPU S10</option>
              {countries.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600">
              Destination Country (optional)
            </label>
            <select
              value={destinationCountryCode}
              onChange={(e) => setDestinationCountryCode(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Not specified</option>
              {countries.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            Analyze Corridor
          </button>
        </div>

        {error && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
      </form>

      {analysis && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Origin</p>
              <p className="mt-2 text-lg font-semibold text-slate-900">
                {analysis.origin ? `${analysis.origin.name} (${analysis.origin.code})` : 'Undetermined'}
              </p>
              {analysis.origin && (
                <p className="mt-0.5 text-xs text-slate-500">{analysis.origin.region}</p>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Destination
              </p>
              <p className="mt-2 text-lg font-semibold text-slate-900">
                {analysis.destination
                  ? `${analysis.destination.name} (${analysis.destination.code})`
                  : 'Undetermined'}
              </p>
              {analysis.destination && (
                <p className="mt-0.5 text-xs text-slate-500">{analysis.destination.region}</p>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Corridor Classification
              </p>
              <p className="mt-2 flex items-center gap-2 text-lg font-semibold capitalize text-blue-800">
                <Globe2 className="h-5 w-5" />
                {analysis.corridorType}
              </p>
              {analysis.origin && analysis.destination && (
                <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                  {analysis.origin.code} <ArrowRight className="h-3 w-3" /> {analysis.destination.code}
                </p>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-slate-900">Resolution Evidence</h2>
            <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm text-slate-600">
              {(analysis.evidence || []).map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-slate-900">
              Suggested Supported Couriers ({analysis.suggestedCouriers?.length || 0})
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {(analysis.suggestedCouriers || []).map((c) => (
                <div key={c.slug} className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-slate-900">{c.name}</p>
                    <span className="rounded bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-800">
                      {c.code}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Regions: {(c.supportedRegions || []).join(', ')}
                  </p>
                  <ul className="mt-2 space-y-1 text-xs text-slate-600">
                    {c.reasons.map((r) => (
                      <li key={r}>• {r}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
