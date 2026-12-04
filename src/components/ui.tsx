import type { ReactNode } from 'react';

export const Logo = ({ size = 'md' }: { size?: 'md' | 'lg' }): ReactNode => (
  <div className="flex items-center gap-2.5">
    <div
      className={`rounded-xl bg-gradient-to-br from-blue-500 to-sky-400 flex items-center justify-center text-white font-black shadow-md shadow-blue-500/25 ${
        size === 'lg' ? 'w-16 h-16 text-3xl' : 'w-9 h-9 text-base'
      }`}
    >
      R
    </div>
    <span className={`font-bold tracking-tight ${size === 'lg' ? 'text-2xl' : 'text-lg'}`}>
      ReplyAI
    </span>
  </div>
);

export const Spinner = ({ className = 'h-5 w-5' }: { className?: string }) => (
  <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
  </svg>
);
