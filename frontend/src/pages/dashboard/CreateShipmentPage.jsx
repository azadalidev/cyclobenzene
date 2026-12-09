import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Info,
  Loader2,
  PackagePlus,
  ShieldAlert,
} from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';

const INITIAL_FORM = {
  sender: {
    name: '',
    company: '',
    email: '',
    phone: '',
    street1: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'US',
  },
  receiver: {
    name: '',
    company: '',
    email: '',
    phone: '',
    street1: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'DE',
  },
  parcel: {
    weight: '2.5',
    weightUnit: 'kg',
    length: '30',
    width: '20',
    height: '15',
    dimensionUnit: 'cm',
    description: '',
  },
  courierSlug: 'dhl-express',
  serviceLevel: '',
  referenceNote: '',
};

export default function CreateShipmentPage() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [couriers, setCouriers] = useState([]);
  const [providerStatus, setProviderStatus] = useState(null);
  const [history, setHistory] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdShipment, setCreatedShipment] = useState(null);

  const loadHistory = () => {
    api
      .get('/shipments', { params: { createdVia: 'authorized_creation', limit: 20 } })
      .then(({ data }) => setHistory(data.shipments || []))
      .catch(() => {});
  };

  useEffect(() => {
    api
      .get('/couriers')
      .then(({ data }) => setCouriers(data.couriers || []))
      .catch(() => {});
    api
      .get('/shipments/creation-status')
      .then(({ data }) => setProviderStatus(data))
      .catch(() => {});
    loadHistory();
  }, []);

  const selectedCourier = couriers.find((c) => c.slug === form.courierSlug);

  const updateSection = (section, field, value) => {
    setForm((prev) => ({
      ...prev,
      [section]: { ...prev[section], [field]: value },
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setCreatedShipment(null);
    setSubmitting(true);
    try {
      const { data } = await api.post('/shipments', {
        ...form,
        parcel: {
          ...form.parcel,
          weight: parseFloat(form.parcel.weight),
          length: parseFloat(form.parcel.length),
          width: parseFloat(form.parcel.width),
          height: parseFloat(form.parcel.height),
        },
      });
      setCreatedShipment(data.shipment);
      setForm(INITIAL_FORM);
      loadHistory();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0b182d]">
          Authorized Shipment Creation
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Create international shipments and retrieve official carrier tracking numbers strictly
          through authorized shipping provider APIs.
        </p>
      </div>

      {/* Authorized Provider Status Notice */}
      {providerStatus && (
        <div
          className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${
            providerStatus.authorizedProviderReady
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-amber-200 bg-amber-50 text-amber-900'
          }`}
        >
          {providerStatus.authorizedProviderReady ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          ) : (
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          )}
          <div>
            <p className="font-semibold">
              {providerStatus.authorizedProviderReady
                ? 'Authorized Shipping Provider Connected'
                : 'Authorized Shipping Provider Not Configured Yet'}
            </p>
            <p className="mt-1 text-xs leading-relaxed opacity-90">
              {providerStatus.policyNotice}
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {providerStatus.providers?.map((p) => (
                <span
                  key={p.providerKey}
                  className={`rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                    p.configured
                      ? 'border-emerald-300 bg-white text-emerald-800'
                      : 'border-amber-300 bg-white/80 text-amber-900'
                  }`}
                >
                  {p.name}: {p.configured ? 'Connected' : 'Awaiting API Key'}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {createdShipment && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <p className="font-semibold">Authorized Shipment Created</p>
          <p className="mt-1">
            Official Tracking Number:{' '}
            <code className="rounded bg-white px-2 py-0.5 font-mono font-bold">
              {createdShipment.trackingNumber}
            </code>{' '}
            ({createdShipment.courierName} · {createdShipment.serviceLevel})
          </p>
          {createdShipment.labelUrl && (
            <a
              href={createdShipment.labelUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 underline"
            >
              Download Official Shipping Label <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Sender & Receiver */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-slate-900">Sender (Origin)</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <input
                required
                placeholder="Sender full name *"
                value={form.sender.name}
                onChange={(e) => updateSection('sender', 'name', e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
              <input
                placeholder="Company"
                value={form.sender.company}
                onChange={(e) => updateSection('sender', 'company', e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
              <input
                required
                placeholder="Street address *"
                value={form.sender.street1}
                onChange={(e) => updateSection('sender', 'street1', e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2 focus:border-blue-600 focus:outline-none"
              />
              <input
                required
                placeholder="City *"
                value={form.sender.city}
                onChange={(e) => updateSection('sender', 'city', e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
              <input
                placeholder="State / Province"
                value={form.sender.state}
                onChange={(e) => updateSection('sender', 'state', e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
              <input
                placeholder="Postal code"
                value={form.sender.postalCode}
                onChange={(e) => updateSection('sender', 'postalCode', e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
              <input
                required
                maxLength={2}
                placeholder="Country (e.g. US) *"
                value={form.sender.country}
                onChange={(e) => updateSection('sender', 'country', e.target.value.toUpperCase())}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-slate-900">Receiver (Destination)</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <input
                required
                placeholder="Receiver full name *"
                value={form.receiver.name}
                onChange={(e) => updateSection('receiver', 'name', e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
              <input
                placeholder="Company"
                value={form.receiver.company}
                onChange={(e) => updateSection('receiver', 'company', e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
              <input
                required
                placeholder="Street address *"
                value={form.receiver.street1}
                onChange={(e) => updateSection('receiver', 'street1', e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2 focus:border-blue-600 focus:outline-none"
              />
              <input
                required
                placeholder="City *"
                value={form.receiver.city}
                onChange={(e) => updateSection('receiver', 'city', e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
              <input
                placeholder="State / Province"
                value={form.receiver.state}
                onChange={(e) => updateSection('receiver', 'state', e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
              <input
                placeholder="Postal code"
                value={form.receiver.postalCode}
                onChange={(e) => updateSection('receiver', 'postalCode', e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
              <input
                required
                maxLength={2}
                placeholder="Country (e.g. DE) *"
                value={form.receiver.country}
                onChange={(e) => updateSection('receiver', 'country', e.target.value.toUpperCase())}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Parcel & Courier Service */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900">
            Parcel Dimensions & Carrier Service
          </h2>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="text-xs text-slate-500">Weight *</label>
              <div className="mt-1 flex gap-1.5">
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  required
                  value={form.parcel.weight}
                  onChange={(e) => updateSection('parcel', 'weight', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <select
                  value={form.parcel.weightUnit}
                  onChange={(e) => updateSection('parcel', 'weightUnit', e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs"
                >
                  <option value="kg">kg</option>
                  <option value="lb">lb</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs text-slate-500">Length ({form.parcel.dimensionUnit})</label>
              <input
                type="number"
                step="0.5"
                value={form.parcel.length}
                onChange={(e) => updateSection('parcel', 'length', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="text-xs text-slate-500">Width ({form.parcel.dimensionUnit})</label>
              <input
                type="number"
                step="0.5"
                value={form.parcel.width}
                onChange={(e) => updateSection('parcel', 'width', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="text-xs text-slate-500">Height ({form.parcel.dimensionUnit})</label>
              <input
                type="number"
                step="0.5"
                value={form.parcel.height}
                onChange={(e) => updateSection('parcel', 'height', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="text-xs text-slate-500">Dimension Unit</label>
              <select
                value={form.parcel.dimensionUnit}
                onChange={(e) => updateSection('parcel', 'dimensionUnit', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="cm">Centimeters (cm)</option>
                <option value="in">Inches (in)</option>
              </select>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div>
              <label className="text-xs text-slate-500">Courier</label>
              <select
                value={form.courierSlug}
                onChange={(e) =>
                  setForm((p) => ({ ...p, courierSlug: e.target.value, serviceLevel: '' }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {couriers.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs text-slate-500">Shipping Service</label>
              <select
                value={form.serviceLevel}
                onChange={(e) => setForm((p) => ({ ...p, serviceLevel: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">Best available authorized rate</option>
                {(selectedCourier?.services || []).map((srv) => (
                  <option key={srv.code} value={srv.name}>
                    {srv.name} ({srv.estimatedDays})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs text-slate-500">Internal Reference</label>
              <input
                placeholder="Order # or invoice note"
                value={form.referenceNote}
                onChange={(e) => setForm((p) => ({ ...p, referenceNote: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="mt-5 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <PackagePlus className="h-4 w-4" />
              )}
              Request Authorized Tracking Number
            </button>
          </div>
        </div>
      </form>

      {/* Creation History */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-sm font-semibold text-slate-900">Shipment Creation History</h2>
        </div>
        {history.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No shipments created through an authorized provider yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Official Tracking #</th>
                  <th className="px-5 py-3 font-medium">Courier / Service</th>
                  <th className="px-5 py-3 font-medium">Route</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Label</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((s) => (
                  <tr key={s._id}>
                    <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-900">
                      {s.trackingNumber}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-700">
                      {s.courierName} · {s.serviceLevel}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600">
                      {s.origin?.countryCode} → {s.destination?.countryCode}
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={s.status} />
                    </td>
                    <td className="px-5 py-3 text-xs">
                      {s.labelUrl ? (
                        <a
                          href={s.labelUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="font-medium text-blue-700 hover:underline"
                        >
                          Open Label
                        </a>
                      ) : (
                        '—'
                      )}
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
