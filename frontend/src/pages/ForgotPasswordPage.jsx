import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import api, { getErrorMessage } from '../services/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [devToken, setDevToken] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setDevToken('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setMessage(data.message);
      if (data.devResetToken) setDevToken(data.devResetToken);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-12">
      <div className="mx-auto w-full max-w-md">
        <div className="text-center">
          <Link to="/" className="inline-block">
            <BrandLogo />
          </Link>
          <h1 className="mt-5 text-2xl font-bold tracking-tight text-[#0b182d]">
            Reset your password
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Enter your account email and we will generate a password reset token.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-7 space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}
          {message && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800">
              <p>{message}</p>
              {devToken && (
                <div className="mt-2 border-t border-emerald-200 pt-2 text-xs">
                  <p className="font-semibold">Development Reset Token:</p>
                  <code className="mt-1 block break-all rounded bg-white p-1.5 font-mono text-slate-800">
                    {devToken}
                  </code>
                  <Link
                    to={`/reset-password?token=${encodeURIComponent(devToken)}`}
                    className="mt-2 inline-block font-semibold text-blue-700 underline"
                  >
                    Continue to Reset Password →
                  </Link>
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700">Email address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Request Reset Link
          </button>

          <p className="pt-2 text-center text-sm text-slate-600">
            Remembered your password?{' '}
            <Link to="/login" className="font-medium text-blue-700">
              Back to Sign In
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
