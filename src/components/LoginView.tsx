import React from 'react';
import { AlertCircle, Landmark } from 'lucide-react';

interface LoginViewProps {
  brandLogoDataUrl: string;
  isSigningIn?: boolean;
  errorMessage?: string | null;
  onSignInGoogle: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  brandLogoDataUrl,
  isSigningIn = false,
  errorMessage = null,
  onSignInGoogle,
}) => {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-slate-50 px-4 py-12 pb-24">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-sm p-8 sm:p-10 text-center">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-navy-900 border border-navy-800 flex items-center justify-center shadow-inner overflow-hidden">
          {brandLogoDataUrl ? (
            <img
              src={brandLogoDataUrl}
              alt="SPM NIWAS Digital Archive Logo"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain p-2 rounded-2xl"
            />
          ) : (
            <Landmark className="w-8 h-8 text-amber-400" />
          )}
        </div>

        <h1 className="mt-5 text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
          SPM NIWAS Digital Archive
        </h1>
        <p className="mt-1.5 text-sm text-slate-500">DMS for scanned files</p>

        <button
          type="button"
          onClick={onSignInGoogle}
          disabled={isSigningIn}
          className="mt-8 w-full inline-flex items-center justify-center gap-3 px-5 py-3 rounded-xl bg-white hover:bg-slate-50 active:scale-[0.99] border border-slate-300 shadow-sm text-sm font-semibold text-slate-800 transition cursor-pointer disabled:opacity-60 disabled:pointer-events-none"
        >
          <svg
            className="w-4 h-4 shrink-0"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          <span>{isSigningIn ? 'Signing in...' : 'Sign in with Google'}</span>
        </button>

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-left text-xs text-rose-800 flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span className="leading-relaxed break-words">{errorMessage}</span>
          </div>
        )}
      </div>
    </div>
  );
};
