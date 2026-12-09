import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, X, LayoutDashboard, ShieldCheck, LogOut } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="focus:outline-none">
          <BrandLogo />
        </Link>

        <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
          <Link to="/track" className="transition-colors hover:text-blue-700">
            Track Shipment
          </Link>
          <a href="/#couriers" className="transition-colors hover:text-blue-700">
            Couriers
          </a>
          <a href="/#how-it-works" className="transition-colors hover:text-blue-700">
            How It Works
          </a>
          <a href="/#features" className="transition-colors hover:text-blue-700">
            Features
          </a>
          <a href="/#faq" className="transition-colors hover:text-blue-700">
            FAQ
          </a>
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {isAuthenticated ? (
            <>
              {isAdmin && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  <ShieldCheck className="h-4 w-4 text-blue-700" />
                  Admin
                </Link>
              )}
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800"
              >
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title={`Sign out (${user?.email})`}
                className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-800"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:text-blue-700"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800"
              >
                Create Account
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className="inline-flex items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
          aria-label="Toggle navigation menu"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            <Link
              to="/track"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-3 py-2 hover:bg-slate-50"
            >
              Track Shipment
            </Link>
            <a
              href="/#couriers"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-3 py-2 hover:bg-slate-50"
            >
              Couriers
            </a>
            <a
              href="/#how-it-works"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-3 py-2 hover:bg-slate-50"
            >
              How It Works
            </a>
            <a
              href="/#features"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-3 py-2 hover:bg-slate-50"
            >
              Features
            </a>
            <a
              href="/#faq"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-3 py-2 hover:bg-slate-50"
            >
              FAQ
            </a>
            <div className="mt-3 flex flex-col gap-2 border-t border-slate-200 pt-3">
              {isAuthenticated ? (
                <>
                  <Link
                    to="/dashboard"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-lg bg-blue-700 px-4 py-2.5 text-center font-medium text-white"
                  >
                    Open Dashboard
                  </Link>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      onClick={() => setMenuOpen(false)}
                      className="rounded-lg border border-slate-200 px-4 py-2.5 text-center font-medium text-slate-700"
                    >
                      Admin Panel
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-slate-600"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-lg border border-slate-200 px-4 py-2.5 text-center font-medium text-slate-700"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-lg bg-blue-700 px-4 py-2.5 text-center font-medium text-white"
                  >
                    Create Free Account
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
