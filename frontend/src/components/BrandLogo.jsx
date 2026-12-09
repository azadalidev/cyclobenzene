import { Compass } from 'lucide-react';

export default function BrandLogo({ dark = false, size = 'md' }) {
  const iconBox =
    size === 'sm' ? 'h-8 w-8 rounded-lg' : 'h-9 w-9 rounded-lg';
  const textSize = size === 'sm' ? 'text-lg' : 'text-xl';

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`${iconBox} inline-flex items-center justify-center bg-blue-700 text-white shadow-xs`}
      >
        <Compass className={size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'} strokeWidth={2.2} />
      </span>
      <span
        className={`${textSize} font-bold tracking-tight ${
          dark ? 'text-white' : 'text-slate-900'
        }`}
      >
        Track<span className={dark ? 'text-blue-400' : 'text-blue-700'}>ora</span>
      </span>
    </span>
  );
}
