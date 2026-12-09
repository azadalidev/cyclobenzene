import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  KeyRound,
  LayoutDashboard,
  Loader2,
  LogOut,
  Package,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Truck,
  Users,
} from 'lucide-react';
import BrandLogo from '../../components/BrandLogo';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import api, { getErrorMessage } from '../../services/api';

const TABS = [
  { id: 'overview', label: 'Overview & Usage', icon: Activity },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'shipments', label: 'Shipments', icon: Package },
  { id: 'couriers', label: 'Couriers', icon: Truck },
  { id: 'api', label: 'API Configuration', icon: KeyRound },
  { id: 'logs', label: 'API Logs & Errors', icon: AlertCircle },
];

export default function AdminDashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Tab states
  const [overviewData, setOverviewData] = useState(null);
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [shipments, setShipments] = useState([]);
  const [couriers, setCouriers] = useState([]);
  const [newCourier, setNewCourier] = useState({
    name: '',
    slug: '',
    code: '',
    countryCode: 'GLOBAL',
    supportedRegions: 'Global',
  });
  const [providers, setProviders] = useState([]);
  const [providerDrafts, setProviderDrafts] = useState({});
  const [logs, setLogs] = useState([]);
  const [errorsOnly, setErrorsOnly] = useState(false);

  const loadTabData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (tab === 'overview') {
        const { data } = await api.get('/admin/overview');
        setOverviewData(data);
      } else if (tab === 'users') {
        const { data } = await api.get('/admin/users', { params: { search: userSearch, limit: 50 } });
        setUsers(data.users || []);
      } else if (tab === 'shipments') {
        const { data } = await api.get('/admin/shipments', { params: { limit: 50 } });
        setShipments(data.shipments || []);
      } else if (tab === 'couriers') {
        const { data } = await api.get('/admin/couriers');
        setCouriers(data.couriers || []);
      } else if (tab === 'api') {
        const { data } = await api.get('/admin/api-configs');
        setProviders(data.providers || []);
        const drafts = {};
        for (const p of data.providers || []) {
          drafts[p.providerKey] = {
            enabled: p.enabled,
            mode: p.mode || 'sandbox',
            baseUrl: p.baseUrl || '',
            apiKey: '',
            apiSecret: '',
          };
        }
        setProviderDrafts(drafts);
      } else if (tab === 'logs') {
        const { data } = await api.get('/admin/logs', {
          params: { errorsOnly: errorsOnly ? 'true' : 'false', limit: 50 },
        });
        setLogs(data.logs || []);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [tab, userSearch, errorsOnly]);

  useEffect(() => {
    loadTabData();
  }, [loadTabData]);

  const toggleUserStatus = async (u) => {
    try {
      await api.patch(`/admin/users/${u._id}`, { isActive: !u.isActive });
      setNotice(`Updated account status for ${u.email}.`);
      loadTabData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const deleteShipment = async (id) => {
    if (!window.confirm('Delete this shipment permanently?')) return;
    try {
      await api.delete(`/admin/shipments/${id}`);
      setNotice('Shipment deleted.');
      loadTabData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleAddCourier = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/admin/couriers', {
        ...newCourier,
        supportedRegions: newCourier.supportedRegions
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setNewCourier({ name: '', slug: '', code: '', countryCode: 'GLOBAL', supportedRegions: 'Global' });
      setNotice('Courier added to Trackora directory.');
      loadTabData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const toggleCourierActive = async (c) => {
    try {
      await api.patch(`/admin/couriers/${c._id}`, { isActive: !c.isActive });
      loadTabData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleSaveProvider = async (providerKey) => {
    setError('');
    setNotice('');
    try {
      const draft = providerDrafts[providerKey];
      const { data } = await api.put(`/admin/api-configs/${providerKey}`, draft);
      setNotice(data.message);
      loadTabData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Admin Topbar */}
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-[#0b182d] text-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link to="/">
              <BrandLogo dark size="sm" />
            </Link>
            <span className="inline-flex items-center gap-1 rounded-md border border-blue-500/40 bg-blue-900/50 px-2 py-0.5 text-[11px] font-semibold text-blue-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin Panel
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="hidden text-slate-400 sm:inline">{user?.email}</span>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-slate-200 hover:bg-slate-800"
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              User View
            </Link>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-slate-300 hover:bg-slate-800"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div className="flex flex-wrap gap-2">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setTab(id);
                  setNotice('');
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                  tab === id
                    ? 'bg-blue-700 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={loadTabData}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
        {notice && (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {notice}
          </div>
        )}

        {/* TAB 1: OVERVIEW */}
        {tab === 'overview' && overviewData && (
          <div className="mt-6 space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: 'Total Users', value: overviewData.overview.totalUsers },
                { label: 'Total Shipments', value: overviewData.overview.totalShipments },
                { label: 'Active Couriers', value: overviewData.overview.activeCouriers },
                {
                  label: 'API Error Rate',
                  value: `${overviewData.overview.errorRate}% (${overviewData.overview.errorApiLogs}/${overviewData.overview.totalApiLogs})`,
                },
              ].map((card) => (
                <div key={card.label} className="rounded-xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    {card.label}
                  </p>
                  <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">{card.value}</p>
                </div>
              ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <h2 className="text-sm font-semibold text-slate-900">
                  Shipment Status Distribution
                </h2>
                <div className="mt-4 space-y-2.5">
                  {(overviewData.statusBreakdown || []).length === 0 ? (
                    <p className="text-sm text-slate-500">No shipments recorded yet.</p>
                  ) : (
                    overviewData.statusBreakdown.map((item) => (
                      <div key={item._id} className="flex items-center justify-between text-sm">
                        <StatusBadge status={item._id} />
                        <span className="font-semibold text-slate-900 tabular-nums">
                          {item.count}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <h2 className="text-sm font-semibold text-slate-900">Recent Tracking Requests</h2>
                <div className="mt-3 divide-y divide-slate-100 text-xs">
                  {(overviewData.recentRequests || []).length === 0 ? (
                    <p className="py-3 text-slate-500">No tracking requests recorded yet.</p>
                  ) : (
                    overviewData.recentRequests.map((req) => (
                      <div key={req._id} className="flex items-center justify-between py-2.5">
                        <div>
                          <span className="font-semibold uppercase text-slate-800">
                            {req.requestType}
                          </span>{' '}
                          <span className="text-slate-500">
                            · {req.totalCount} items ({req.successCount} ok)
                          </span>
                        </div>
                        <span className="text-slate-500">
                          {req.user?.email || 'Public visitor'}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: USERS */}
        {tab === 'users' && (
          <div className="mt-6 space-y-4">
            <div className="flex gap-3">
              <input
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search users by name, email, or company..."
                className="w-full max-w-md rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm"
              />
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-medium">User</th>
                      <th className="px-4 py-3 font-medium">Company</th>
                      <th className="px-4 py-3 font-medium">Role</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users.map((u) => (
                      <tr key={u._id}>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-900">{u.name}</div>
                          <div className="text-xs text-slate-500">{u.email}</div>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">{u.company || '—'}</td>
                        <td className="px-4 py-3">
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium capitalize text-slate-700">
                            {u.role}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              u.isActive
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-red-50 text-red-700'
                            }`}
                          >
                            {u.isActive ? 'Active' : 'Disabled'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => toggleUserStatus(u)}
                            className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            {u.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: SHIPMENTS */}
        {tab === 'shipments' && (
          <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-medium">Tracking Number</th>
                    <th className="px-4 py-3 font-medium">Owner</th>
                    <th className="px-4 py-3 font-medium">Courier</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Source</th>
                    <th className="px-4 py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {shipments.map((s) => (
                    <tr key={s._id}>
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">
                        {s.trackingNumber}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {s.user?.email || 'Public'}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">{s.courierName}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={s.status} />
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">{s.dataSource}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => deleteShipment(s._id)}
                          className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {shipments.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-500">
                        No shipments in database yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: COURIERS */}
        {tab === 'couriers' && (
          <div className="mt-6 space-y-6">
            <form
              onSubmit={handleAddCourier}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <h2 className="text-sm font-semibold text-slate-900">Add International Courier</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-5">
                <input
                  required
                  placeholder="Name (e.g. DPD)"
                  value={newCourier.name}
                  onChange={(e) => setNewCourier((p) => ({ ...p, name: e.target.value }))}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="Slug (e.g. dpd)"
                  value={newCourier.slug}
                  onChange={(e) => setNewCourier((p) => ({ ...p, slug: e.target.value }))}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="Code (e.g. DPD)"
                  value={newCourier.code}
                  onChange={(e) => setNewCourier((p) => ({ ...p, code: e.target.value }))}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  placeholder="Regions (comma-sep)"
                  value={newCourier.supportedRegions}
                  onChange={(e) =>
                    setNewCourier((p) => ({ ...p, supportedRegions: e.target.value }))
                  }
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
                >
                  <Plus className="h-4 w-4" />
                  Add Courier
                </button>
              </div>
            </form>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-medium">Courier</th>
                    <th className="px-4 py-3 font-medium">Slug / Code</th>
                    <th className="px-4 py-3 font-medium">Regions</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 text-right font-medium">Toggle</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {couriers.map((c) => (
                    <tr key={c._id}>
                      <td className="px-4 py-3 font-medium text-slate-900">{c.name}</td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600">
                        {c.slug} ({c.code})
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {(c.supportedRegions || []).join(', ')}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            c.isActive
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {c.isActive ? 'Active' : 'Disabled'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => toggleCourierActive(c)}
                          className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          {c.isActive ? 'Disable' : 'Enable'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: API CONFIGURATION (Encrypted Backend Storage) */}
        {tab === 'api' && (
          <div className="mt-6 space-y-4">
            <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-xs text-blue-900">
              <strong>Security Notice:</strong> API keys submitted here are encrypted at rest on the
              backend server with AES-256-GCM and never returned to the browser. Leave the API Key
              input blank to keep the existing stored credential.
            </div>

            {providers.map((p) => {
              const draft = providerDrafts[p.providerKey] || {};
              return (
                <div
                  key={p.providerKey}
                  className="rounded-xl border border-slate-200 bg-white p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">{p.displayName}</h3>
                      <p className="text-xs text-slate-500">
                        Stored key: <span className="font-mono">{p.maskedKey}</span>
                        {p.supportsShipmentCreation ? ' · Supports Authorized Shipment Creation' : ''}
                      </p>
                    </div>

                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={Boolean(draft.enabled)}
                        onChange={(e) =>
                          setProviderDrafts((prev) => ({
                            ...prev,
                            [p.providerKey]: { ...prev[p.providerKey], enabled: e.target.checked },
                          }))
                        }
                        className="h-4 w-4 rounded border-slate-300 text-blue-700"
                      />
                      Enabled
                    </label>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <input
                      type="password"
                      placeholder="New API Key (write-only)"
                      value={draft.apiKey || ''}
                      onChange={(e) =>
                        setProviderDrafts((prev) => ({
                          ...prev,
                          [p.providerKey]: { ...prev[p.providerKey], apiKey: e.target.value },
                        }))
                      }
                      className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                    <select
                      value={draft.mode || 'sandbox'}
                      onChange={(e) =>
                        setProviderDrafts((prev) => ({
                          ...prev,
                          [p.providerKey]: { ...prev[p.providerKey], mode: e.target.value },
                        }))
                      }
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="sandbox">Sandbox / Test</option>
                      <option value="production">Production</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleSaveProvider(p.providerKey)}
                      className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
                    >
                      Save Configuration
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 6: API LOGS & ERROR MONITORING */}
        {tab === 'logs' && (
          <div className="mt-6 space-y-4">
            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={errorsOnly}
                  onChange={(e) => setErrorsOnly(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-700"
                />
                Show errors only (HTTP 4xx / 5xx)
              </label>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-medium">Time</th>
                      <th className="px-4 py-3 font-medium">Method / Path</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium">Latency</th>
                      <th className="px-4 py-3 font-medium">Provider</th>
                      <th className="px-4 py-3 font-medium">Error / Message</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {logs.map((log) => (
                      <tr key={log._id} className={log.isError ? 'bg-red-50/40' : ''}>
                        <td className="px-4 py-2.5 whitespace-nowrap text-slate-500 tabular-nums">
                          {new Date(log.createdAt).toLocaleTimeString()}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-slate-800">
                          <span className="font-bold">{log.method}</span> {log.path}
                        </td>
                        <td className="px-4 py-2.5">
                          <span
                            className={`rounded px-2 py-0.5 font-semibold ${
                              log.statusCode >= 400
                                ? 'bg-red-100 text-red-800'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {log.statusCode}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 tabular-nums text-slate-600">
                          {log.durationMs} ms
                        </td>
                        <td className="px-4 py-2.5 text-slate-600">{log.provider}</td>
                        <td className="px-4 py-2.5 text-red-700">{log.errorMessage || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {loading && !overviewData && tab === 'overview' && (
          <div className="flex items-center justify-center py-16 text-sm text-slate-500">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading administrator metrics...
          </div>
        )}
      </div>
    </div>
  );
}
