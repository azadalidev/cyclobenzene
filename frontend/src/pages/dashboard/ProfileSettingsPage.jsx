import { useState } from 'react';
import { Loader2, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api, { getErrorMessage } from '../../services/api';

export default function ProfileSettingsPage() {
  const { user, updateUserState } = useAuth();
  const [profile, setProfile] = useState({
    name: user?.name || '',
    company: user?.company || '',
    phone: user?.phone || '',
    country: user?.country || 'US',
    timezone: user?.timezone || 'UTC',
  });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [profileMsg, setProfileMsg] = useState({ type: '', text: '' });
  const [passwordMsg, setPasswordMsg] = useState({ type: '', text: '' });

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg({ type: '', text: '' });
    try {
      const { data } = await api.put('/auth/profile', profile);
      updateUserState(data.user);
      setProfileMsg({ type: 'success', text: 'Profile updated successfully.' });
    } catch (err) {
      setProfileMsg({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    setSavingPassword(true);
    setPasswordMsg({ type: '', text: '' });
    try {
      const { data } = await api.put('/auth/change-password', passwords);
      setPasswords({ currentPassword: '', newPassword: '' });
      setPasswordMsg({ type: 'success', text: data.message });
    } catch (err) {
      setPasswordMsg({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleRemoveSaved = async (trackingNumber) => {
    try {
      const { data } = await api.delete(
        `/auth/saved-tracking/${encodeURIComponent(trackingNumber)}`
      );
      updateUserState({ ...user, savedTrackingNumbers: data.savedTrackingNumbers });
    } catch {
      // Ignore
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0b182d]">Profile Settings</h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage your account information, password security, and saved tracking numbers.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Profile Form */}
        <form
          onSubmit={handleProfileSave}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"
        >
          <h2 className="text-sm font-semibold text-slate-900">Account Information</h2>

          {profileMsg.text && (
            <div
              className={`rounded-lg px-3.5 py-2 text-xs font-medium ${
                profileMsg.type === 'error'
                  ? 'border border-red-200 bg-red-50 text-red-700'
                  : 'border border-emerald-200 bg-emerald-50 text-emerald-800'
              }`}
            >
              {profileMsg.text}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600">Email (read-only)</label>
            <input
              disabled
              value={user?.email || ''}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600">Full Name</label>
            <input
              required
              value={profile.name}
              onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-600">Company</label>
              <input
                value={profile.company}
                onChange={(e) => setProfile((p) => ({ ...p, company: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">Phone</label>
              <input
                value={profile.phone}
                onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-600">Country Code</label>
              <input
                maxLength={2}
                value={profile.country}
                onChange={(e) =>
                  setProfile((p) => ({ ...p, country: e.target.value.toUpperCase() }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">Timezone</label>
              <input
                value={profile.timezone}
                onChange={(e) => setProfile((p) => ({ ...p, timezone: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
          >
            {savingProfile && <Loader2 className="h-4 w-4 animate-spin" />}
            Save Profile
          </button>
        </form>

        {/* Change Password */}
        <form
          onSubmit={handlePasswordSave}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"
        >
          <h2 className="text-sm font-semibold text-slate-900">Change Password</h2>

          {passwordMsg.text && (
            <div
              className={`rounded-lg px-3.5 py-2 text-xs font-medium ${
                passwordMsg.type === 'error'
                  ? 'border border-red-200 bg-red-50 text-red-700'
                  : 'border border-emerald-200 bg-emerald-50 text-emerald-800'
              }`}
            >
              {passwordMsg.text}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600">Current Password</label>
            <input
              type="password"
              required
              value={passwords.currentPassword}
              onChange={(e) =>
                setPasswords((p) => ({ ...p, currentPassword: e.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600">New Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={passwords.newPassword}
              onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
              placeholder="Minimum 8 characters"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={savingPassword}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {savingPassword && <Loader2 className="h-4 w-4 animate-spin" />}
            Update Password
          </button>
        </form>
      </div>

      {/* Saved Tracking Numbers */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-sm font-semibold text-slate-900">
          Saved Tracking Numbers ({user?.savedTrackingNumbers?.length || 0})
        </h2>
        {!user?.savedTrackingNumbers?.length ? (
          <p className="mt-2 text-sm text-slate-500">
            You haven&apos;t bookmarked any tracking numbers yet.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-slate-100">
            {user.savedTrackingNumbers.map((item) => (
              <div
                key={item.trackingNumber}
                className="flex items-center justify-between py-2.5 text-sm"
              >
                <div>
                  <span className="font-mono font-semibold text-slate-900">
                    {item.trackingNumber}
                  </span>
                  {item.courierSlug && (
                    <span className="ml-2 text-xs text-slate-500">{item.courierSlug}</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveSaved(item.trackingNumber)}
                  className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
