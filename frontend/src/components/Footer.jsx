import { Link } from 'react-router-dom';
import BrandLogo from './BrandLogo';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-[#0b182d] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <BrandLogo dark size="sm" />
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">
              Trackora is a global shipment tracking and logistics workspace built for transparent
              multi-carrier visibility, bulk CSV workflows, and authorized shipping integrations.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
              Platform
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm">
              <li>
                <Link to="/track" className="text-slate-400 transition-colors hover:text-white">
                  Track a Shipment
                </Link>
              </li>
              <li>
                <Link to="/dashboard/bulk" className="text-slate-400 transition-colors hover:text-white">
                  Bulk CSV Tracking
                </Link>
              </li>
              <li>
                <Link to="/dashboard/geo-match" className="text-slate-400 transition-colors hover:text-white">
                  Geo-Matched Corridors
                </Link>
              </li>
              <li>
                <Link to="/dashboard/create-shipment" className="text-slate-400 transition-colors hover:text-white">
                  Authorized Shipments
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
              Company & Legal
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm">
              <li>
                <Link to="/contact" className="text-slate-400 transition-colors hover:text-white">
                  Contact Support
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="text-slate-400 transition-colors hover:text-white">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="text-slate-400 transition-colors hover:text-white">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-800 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} Trackora Logistics Technologies. All rights reserved.</p>
          <p>Built for transparent international carrier visibility.</p>
        </div>
      </div>
    </footer>
  );
}
