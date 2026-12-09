import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  Calendar,
  CheckCircle2,
  Clock,
  Globe2,
  Info,
  MapPin,
  Package,
} from 'lucide-react';
import StatusBadge from './StatusBadge';

function formatDate(value) {
  if (!value) return 'Not available';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return 'Not available';
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatDateTime(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const PROGRESS_STEPS = [
  { key: 'info_received', label: 'Picked Up / Info' },
  { key: 'in_transit', label: 'In Transit' },
  { key: 'out_for_delivery', label: 'Out for Delivery' },
  { key: 'delivered', label: 'Delivered' },
];

function getStepIndex(status) {
  if (status === 'delivered') return 3;
  if (status === 'out_for_delivery') return 2;
  if (status === 'in_transit' || status === 'delayed' || status === 'exception') return 1;
  if (status === 'info_received') return 0;
  return -1;
}

export default function TrackingResultCard({ item, onSave, isSaved = false }) {
  if (!item.success) {
    return (
      <div className="rounded-xl border border-red-200 bg-white p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-sm font-semibold text-slate-900">{item.trackingNumber}</p>
            <p className="mt-1 text-sm text-red-700">{item.error || 'Could not retrieve tracking information.'}</p>
          </div>
          <StatusBadge status="exception" />
        </div>
      </div>
    );
  }

  const originText =
    [item.origin?.city, item.origin?.country || item.origin?.countryCode]
      .filter(Boolean)
      .join(', ') || 'Pending carrier scan';
  const destText =
    [item.destination?.city, item.destination?.country || item.destination?.countryCode]
      .filter(Boolean)
      .join(', ') || 'Pending carrier scan';

  const activeStep = getStepIndex(item.status);

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      {/* Data Source Disclosure Banner */}
      {item.isDemonstrationData ? (
        <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-5 py-2.5 text-xs text-amber-900">
          <Info className="h-4 w-4 shrink-0 text-amber-700" />
          <span>
            <strong className="font-semibold">Demonstration Data:</strong>{' '}
            {item.demonstrationNotice ||
              'Displayed for preview because no live courier API key is currently enabled.'}
          </span>
        </div>
      ) : (
        <div className="flex items-center gap-2 border-b border-emerald-200 bg-emerald-50 px-5 py-2 text-xs text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>
            Live Carrier Response via <strong className="uppercase">{item.dataSource}</strong>
          </span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 p-5 sm:p-6">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-lg font-bold tracking-tight text-slate-900">
              {item.trackingNumber}
            </span>
            <StatusBadge status={item.status} />
          </div>
          <p className="mt-1 text-sm text-slate-600">
            <span className="font-medium text-slate-900">{item.courierName}</span>
            {item.serviceLevel ? ` · ${item.serviceLevel}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {onSave && (
            <button
              type="button"
              onClick={() => onSave(item)}
              disabled={isSaved}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                isSaved
                  ? 'border-blue-200 bg-blue-50 text-blue-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" />
              {isSaved ? 'Saved' : 'Save'}
            </button>
          )}
        </div>
      </div>

      {/* Route & Key Metrics */}
      <div className="grid gap-4 border-b border-slate-100 bg-slate-50/70 px-5 py-4 sm:grid-cols-3 sm:px-6">
        <div className="sm:col-span-2">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Route</p>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-sm font-medium text-slate-900">
            <span>{originText}</span>
            <ArrowRight className="h-4 w-4 text-slate-400" />
            <span>{destText}</span>
            {item.geoMatch?.corridorType && item.geoMatch.corridorType !== 'undetermined' && (
              <span className="inline-flex items-center gap-1 rounded bg-slate-200/80 px-2 py-0.5 text-[11px] font-medium capitalize text-slate-700">
                <Globe2 className="h-3 w-3" />
                {item.geoMatch.corridorType}
              </span>
            )}
          </div>
          {item.statusMessage && (
            <p className="mt-1.5 text-xs text-slate-600">{item.statusMessage}</p>
          )}
        </div>

        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            {item.status === 'delivered' ? 'Delivered On' : 'Estimated Delivery'}
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-slate-900">
            <Calendar className="h-4 w-4 text-blue-700" />
            {item.status === 'delivered'
              ? formatDate(item.deliveredAt)
              : formatDate(item.estimatedDelivery)}
          </p>
          {item.signedBy && (
            <p className="mt-1 text-xs text-emerald-700">Signed by: {item.signedBy}</p>
          )}
        </div>
      </div>

      {/* Exception Alert */}
      {item.isException && (
        <div className="flex items-start gap-2.5 border-b border-red-100 bg-red-50/70 px-5 py-3 text-sm text-red-800 sm:px-6">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <div>
            <span className="font-semibold">Shipment Exception / Delay: </span>
            {item.exceptionReason || item.statusMessage}
          </div>
        </div>
      )}

      {/* Simple Progress Bar */}
      <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
        <div className="grid grid-cols-4 gap-2">
          {PROGRESS_STEPS.map((step, idx) => {
            const done = idx <= activeStep;
            return (
              <div key={step.key} className="space-y-1.5">
                <div
                  className={`h-1.5 w-full rounded-full ${
                    done
                      ? item.isException && idx === activeStep
                        ? 'bg-amber-500'
                        : 'bg-blue-700'
                      : 'bg-slate-200'
                  }`}
                />
                <p
                  className={`text-[11px] font-medium ${
                    done ? 'text-slate-900' : 'text-slate-400'
                  }`}
                >
                  {step.label}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Movement Timeline */}
      <div className="p-5 sm:p-6">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Shipment History ({item.events?.length || 0} checkpoints)
        </h4>

        {item.events && item.events.length > 0 ? (
          <ol className="mt-4 space-y-4 border-l-2 border-slate-200 pl-4">
            {item.events.map((ev, index) => (
              <li key={ev.providerEventId || `${ev.timestamp}-${index}`} className="relative">
                <span
                  className={`absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full ring-4 ring-white ${
                    ev.isException
                      ? 'bg-amber-500'
                      : index === 0
                      ? 'bg-blue-700'
                      : 'bg-slate-300'
                  }`}
                />
                <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-start">
                  <div>
                    <p className="text-sm font-medium text-slate-900">{ev.description}</p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {ev.location?.rawLocation ||
                        [ev.location?.city, ev.location?.state, ev.location?.country]
                          .filter(Boolean)
                          .join(', ') ||
                        'Location not provided'}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs text-slate-500 tabular-nums">
                    <Clock className="h-3 w-3" />
                    {formatDateTime(ev.timestamp)}
                  </span>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <div className="mt-3 flex items-center gap-2.5 rounded-lg border border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
            <Package className="h-4 w-4 text-slate-400" />
            <span>No carrier scan checkpoints available yet.</span>
          </div>
        )}
      </div>
    </div>
  );
}
