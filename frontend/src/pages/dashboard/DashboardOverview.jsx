import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Package,
  Search,
  Truck,
} from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';

export default function DashboardOverview() {
  const [stats, setStats] = useState({ total: 0, inTransit: 0, delivered: 0, delayed: 0 });
  const [recentShipments, setRecentShipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quickInput, setQuickInput] = useState('');
  const [trackingBusy, setTrackingBusy] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const loadOverview = useCallback(async () => {
    try {
      const { data } = await api.get('/shipments/stats');
      setStats(data.stats);
      setRecentShipments(data.recentShipments || []);
    } catch {
      // Handled silently on initial load
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleQuickTrack = async (e) => {
    e.preventDefault();
    if (!quickInput.trim()) return;
    setTrackingBusy(true);
    setFeedback({ type: '', text: '' });
    try {
      const { data } = await api.post('/track', { trackingNumbers: quickInput });
      const okCount = (data.results || []).filter((r) => r.success).length;
      setFeedback({
        type: 'success',
        text: `Tracked and saved ${okCount} shipment(s) to your dashboard.`,
      });
      setQuickInput('');
      await loadOverview();
    } catch (err) {
      setFeedback({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setTrackingBusy(false);
    }
  };

  const kpis = [
    { label: 'Total Shipments', value: stats.total, icon: Package, tone: 'text-slate-700 bg-slate-100' },
    { label: 'In Transit', value: stats.inTransit, icon: Truck, tone: 'text-blue-700 bg-blue-50' },
    { label: 'Delivered', value: stats.delivered, icon: CheckCircle2, tone: 'text-emerald-700 bg-emerald-50' },
    { label: 'Delayed / Exceptions', value: stats.delayed, icon: AlertTriangle, tone: 'text-amber-700 bg-amber-50' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0b182d]">Dashboard Overview</h1>
        <p className="mt-1 text-sm text-slate-600">
          Monitor shipment volumes, track new numbers, and review recent carrier activity.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
              <span className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${tone}`}>
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
              {loading ? '—' : value}
            </p>
          </div>
        ))}
      </div>

      {/* Quick Track Form */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-slate-900">Quick Track & Save Shipment</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Track one or more numbers (try <code className="font-mono">TRK-DEMO-1001</code>,{' '}
          <code className="font-mono">TRK-DEMO-2002</code>, or <code className="font-mono">TRK-DEMO-3003</code>).
        </p>
        <form onSubmit={handleQuickTrack} className="mt-3 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={quickInput}
            onChange={(e) => setQuickInput(e.target.value)}
            placeholder="Enter tracking number(s) separated by commas..."
            className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm placeholder:font-sans focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
          />
          <button
            type="submit"
            disabled={trackingBusy}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
          >
            {trackingBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            Track & Save
          </button>
        </form>
        {feedback.text && (
          <p
            className={`mt-3 rounded-lg px-3 py-2 text-xs font-medium ${
              feedback.type === 'error'
                ? 'border border-red-200 bg-red-50 text-red-700'
                : 'border border-emerald-200 bg-emerald-50 text-emerald-800'
            }`}
          >
            {feedback.text}
          </p>
        )}
      </div>

      {/* Recent Shipments Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-sm font-semibold text-slate-900">Recent Tracking Activity</h2>
          <Link
            to="/dashboard/shipments"
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800"
          >
            View all shipments <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading recent shipments...</div>
        ) : recentShipments.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm text-slate-600">No shipments tracked yet.</p>
            <p className="mt-1 text-xs text-slate-500">
              Use the quick tracker above or upload a CSV file in Bulk Tracking to get started.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Tracking Number</th>
                  <th className="px-5 py-3 font-medium">Courier</th>
                  <th className="px-5 py-3 font-medium">Route</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Source</th>
                  <th className="px-5 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentShipments.map((s) => (
                  <tr key={s._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-900">
                      {s.trackingNumber}
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{s.courierName}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {[s.origin?.city, s.origin?.countryCode].filter(Boolean).join(', ') || '—'} →{' '}
                      {[s.destination?.city, s.destination?.countryCode].filter(Boolean).join(', ') || '—'}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={s.status} />
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                          s.isDemonstrationData
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {s.isDemonstrationData ? 'Demo' : s.dataSource}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        to={`/dashboard/shipments/${s._id}`}
                        className="text-xs font-medium text-blue-700 hover:underline"
                      >
                        Details
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
