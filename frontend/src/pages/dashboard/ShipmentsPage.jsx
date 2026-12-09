import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Download, RefreshCw, Search, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';

export default function ShipmentsPage() {
  const [shipments, setShipments] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');

  const fetchShipments = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get('/shipments', {
          params: { page, limit: 12, search, status },
        });
        setShipments(data.shipments || []);
        setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    },
    [search, status]
  );

  useEffect(() => {
    const t = setTimeout(() => fetchShipments(1), 250);
    return () => clearTimeout(t);
  }, [fetchShipments]);

  const handleRefresh = async (id) => {
    setBusyId(id);
    try {
      await api.post(`/shipments/${id}/refresh`);
      await fetchShipments(pagination.page);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyId('');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this shipment from your account?')) return;
    setBusyId(id);
    try {
      await api.delete(`/shipments/${id}`);
      await fetchShipments(pagination.page);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyId('');
    }
  };

  const handleExportCsv = async () => {
    try {
      const response = await api.get('/shipments/export', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'trackora-shipments.csv';
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(getErrorMessage(err, 'Export failed.'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0b182d]">My Shipments</h1>
          <p className="mt-1 text-sm text-slate-600">
            Search, filter, refresh carrier checkpoints, and export your shipment records.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by tracking number, courier, or city..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-blue-600 focus:outline-none"
          />
        </div>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-600 focus:outline-none sm:w-48"
        >
          <option value="all">All Statuses</option>
          <option value="in_transit">In Transit</option>
          <option value="out_for_delivery">Out for Delivery</option>
          <option value="delivered">Delivered</option>
          <option value="delayed">Delayed / Exception</option>
          <option value="pending">Pending</option>
        </select>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">Loading shipments...</div>
        ) : shipments.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No shipments match your filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Tracking Number</th>
                  <th className="px-5 py-3 font-medium">Courier</th>
                  <th className="px-5 py-3 font-medium">Origin → Destination</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Source</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {shipments.map((s) => (
                  <tr key={s._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <Link
                        to={`/dashboard/shipments/${s._id}`}
                        className="font-mono text-xs font-semibold text-blue-700 hover:underline"
                      >
                        {s.trackingNumber}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{s.courierName}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {[s.origin?.city, s.origin?.countryCode].filter(Boolean).join(', ') || '—'} →{' '}
                      {[s.destination?.city, s.destination?.countryCode].filter(Boolean).join(', ') || '—'}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={s.status} />
                    </td>
                    <td className="px-5 py-3.5 text-xs">
                      <span
                        className={`rounded px-2 py-0.5 font-medium ${
                          s.isDemonstrationData
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {s.isDemonstrationData ? 'Demonstration' : s.dataSource}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleRefresh(s._id)}
                          disabled={busyId === s._id}
                          title="Refresh tracking"
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                        >
                          <RefreshCw
                            className={`h-3.5 w-3.5 ${busyId === s._id ? 'animate-spin' : ''}`}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(s._id)}
                          disabled={busyId === s._id}
                          title="Delete shipment"
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pagination.pages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 text-xs text-slate-600">
            <span>
              Page {pagination.page} of {pagination.pages} ({pagination.total} shipments)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => fetchShipments(pagination.page - 1)}
                className="rounded border border-slate-300 px-3 py-1 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.pages}
                onClick={() => fetchShipments(pagination.page + 1)}
                className="rounded border border-slate-300 px-3 py-1 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
