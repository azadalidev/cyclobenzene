import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Upload,
  XCircle,
} from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';

export default function BulkTrackingPage() {
  const [mode, setMode] = useState('manual');
  const [manualText, setManualText] = useState(
    'TRK-DEMO-1001\nTRK-DEMO-2002\nTRK-DEMO-3003\nRR123456789GB'
  );
  const [courierSlug, setCourierSlug] = useState('');
  const [couriers, setCouriers] = useState([]);
  const [csvFile, setCsvFile] = useState(null);
  const [activeJob, setActiveJob] = useState(null);
  const [history, setHistory] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadHistory = () => {
    api
      .get('/bulk/history')
      .then(({ data }) => setHistory(data.jobs || []))
      .catch(() => {});
  };

  useEffect(() => {
    api
      .get('/couriers')
      .then(({ data }) => setCouriers(data.couriers || []))
      .catch(() => {});
    loadHistory();
  }, []);

  // Poll background job until completed
  useEffect(() => {
    if (!activeJob || activeJob.status === 'completed' || activeJob.status === 'failed') {
      return;
    }
    const timer = setInterval(async () => {
      try {
        const { data } = await api.get(`/bulk/${activeJob._id}`);
        setActiveJob(data.job);
        if (data.job.status === 'completed' || data.job.status === 'failed') {
          loadHistory();
        }
      } catch {
        clearInterval(timer);
      }
    }, 1500);
    return () => clearInterval(timer);
  }, [activeJob]);

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/bulk/manual', {
        trackingNumbers: manualText,
        courierSlug,
      });
      setActiveJob(data.job);
      loadHistory();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCsvSubmit = async (e) => {
    e.preventDefault();
    if (!csvFile) {
      setError('Select a CSV file before uploading.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('file', csvFile);
      const { data } = await api.post('/bulk/csv', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setActiveJob(data.job);
      setCsvFile(null);
      loadHistory();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadSampleCsv = () => {
    const sample = [
      'tracking_number,courier_slug',
      'TRK-DEMO-1001,dhl-express',
      'TRK-DEMO-2002,fedex',
      'TRK-DEMO-3003,ups',
      'RR123456789GB,royal-mail',
    ].join('\n');
    const blob = new Blob([sample], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'trackora-sample-bulk.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJob = async (jobId) => {
    try {
      const res = await api.get(`/bulk/${jobId}/export`, { responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `trackora-bulk-${jobId}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleOpenHistoryJob = async (jobId) => {
    try {
      const { data } = await api.get(`/bulk/${jobId}`);
      setActiveJob(data.job);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0b182d]">
            Bulk Shipment Tracking
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Process up to 200 tracking numbers via paste or CSV upload with automatic courier
            detection and CSV export.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadSampleCsv}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <Download className="h-3.5 w-3.5" />
          Download Sample CSV
        </button>
      </div>

      {/* Mode Switcher + Input Panel */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex gap-2 border-b border-slate-200 pb-4">
          <button
            type="button"
            onClick={() => setMode('manual')}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              mode === 'manual'
                ? 'bg-blue-700 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Enter Multiple Numbers
          </button>
          <button
            type="button"
            onClick={() => setMode('csv')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              mode === 'csv'
                ? 'bg-blue-700 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Upload className="h-4 w-4" />
            Upload CSV File
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {error}
          </div>
        )}

        {mode === 'manual' ? (
          <form onSubmit={handleManualSubmit} className="mt-4 space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Tracking Numbers (one per line or comma-separated)
              </label>
              <textarea
                rows={5}
                value={manualText}
                onChange={(e) => setManualText(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <select
                value={courierSlug}
                onChange={(e) => setCourierSlug(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 sm:w-64"
              >
                <option value="">Auto-detect per shipment</option>
                {couriers.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Process Batch
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleCsvSubmit} className="mt-4 space-y-4">
            <div className="rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center">
              <FileSpreadsheet className="mx-auto h-8 w-8 text-blue-700" />
              <p className="mt-2 text-sm font-medium text-slate-800">
                Upload a CSV with column 1 as <code className="font-mono">tracking_number</code> and
                optional column 2 as <code className="font-mono">courier_slug</code>
              </p>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => setCsvFile(e.target.files?.[0] || null)}
                className="mt-4 text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-700 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-blue-800"
              />
              {csvFile && (
                <p className="mt-2 text-xs font-medium text-slate-600">Selected: {csvFile.name}</p>
              )}
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting || !csvFile}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Upload & Process CSV
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Active Batch Results */}
      {activeJob && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Batch Results{' '}
                <span className="ml-1 font-normal text-slate-500">
                  ({activeJob.processedCount}/{activeJob.totalCount} processed ·{' '}
                  <span className="text-emerald-700">{activeJob.successCount} succeeded</span> ·{' '}
                  <span className="text-red-700">{activeJob.failedCount} failed</span>)
                </span>
              </h2>
            </div>
            <button
              type="button"
              onClick={() => handleExportJob(activeJob._id)}
              disabled={activeJob.status !== 'completed'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              Export Results CSV
            </button>
          </div>

          {activeJob.status !== 'completed' && activeJob.status !== 'failed' && (
            <div className="flex items-center gap-2 border-b border-blue-100 bg-blue-50 px-5 py-3 text-xs text-blue-800">
              <Loader2 className="h-4 w-4 animate-spin" />
              Processing batch in background... ({activeJob.processedCount} of {activeJob.totalCount})
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Result</th>
                  <th className="px-4 py-3 font-medium">Tracking Number</th>
                  <th className="px-4 py-3 font-medium">Courier</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Route</th>
                  <th className="px-4 py-3 font-medium">Source / Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(activeJob.results || []).map((row) => (
                  <tr key={row.trackingNumber} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      {row.success ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-600" />
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">
                      {row.trackingNumber}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {row.courierName || row.detectedCourier || '—'}
                    </td>
                    <td className="px-4 py-3">
                      {row.success ? (
                        <StatusBadge status={row.status} />
                      ) : (
                        <span className="text-xs text-red-700">{row.error}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {row.origin || '—'} → {row.destination || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {row.success ? (
                        <span
                          className={`rounded px-2 py-0.5 font-medium ${
                            row.isDemonstrationData
                              ? 'bg-amber-50 text-amber-800'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {row.isDemonstrationData ? 'Demo' : row.dataSource}
                        </span>
                      ) : (
                        'Failed'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Recent Bulk Jobs */}
      {history.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-semibold text-slate-900">Previous Bulk Batches</h3>
          <div className="mt-3 divide-y divide-slate-100">
            {history.map((job) => (
              <div
                key={job._id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
              >
                <div>
                  <span className="font-medium text-slate-900">
                    {job.sourceFileName || (job.requestType === 'bulk_csv' ? 'CSV Upload' : 'Manual Batch')}
                  </span>
                  <span className="ml-2 text-slate-500">
                    {job.totalCount} items · {job.successCount} ok / {job.failedCount} failed ·{' '}
                    {new Date(job.createdAt).toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleOpenHistoryJob(job._id)}
                    className="font-medium text-blue-700 hover:underline"
                  >
                    View
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportJob(job._id)}
                    className="font-medium text-slate-600 hover:text-slate-900"
                  >
                    CSV
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
