import React, { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { Landmark, LogIn, Power, Settings } from 'lucide-react';
import type { RoleMode } from '../types/archive';

interface HeaderProps {
  role: RoleMode;
  brandLogoDataUrl: string;
  firebaseUser: User | null;
  isCloudAdmin: boolean;
  isSuperAdmin: boolean;
  onNavigateHome: () => void;
  onSignInGoogle: () => void;
  onSignOut: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  role,
  brandLogoDataUrl,
  firebaseUser,
  isCloudAdmin,
  isSuperAdmin,
  onNavigateHome,
  onSignInGoogle,
  onSignOut,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const displayName = firebaseUser?.displayName || 'SPM NIWAS';
  const displayEmail = firebaseUser?.email || 'director@spmniwas.in';
  const avatarInitial = displayName.charAt(0).toUpperCase() || 'S';

  return (
    <header className="bg-navy-900 text-white border-b border-navy-800 relative z-30 shadow-md">
      {/* Top Tricolor Accent Bar */}
      <div className="h-1 w-full bg-gradient-to-r from-amber-500 via-white to-emerald-600" />

      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between py-4 gap-4">
          {/* Brand & Institutional Identity */}
          <button
            type="button"
            onClick={onNavigateHome}
            title="Go to Home"
            className="flex items-center gap-3.5 min-w-0 text-left rounded-xl hover:opacity-90 active:scale-[0.99] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer"
          >
            <div className="w-11 h-11 rounded-xl bg-navy-800 border border-navy-700 flex items-center justify-center shadow-inner shrink-0 overflow-hidden">
              {brandLogoDataUrl ? (
                <img
                  src={brandLogoDataUrl}
                  alt="SPM-NIWAS Logo"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain p-1 rounded-xl"
                />
              ) : (
                <Landmark className="w-5 h-5 text-amber-400" />
              )}
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-white truncate">
                SPM NIWAS Digital Archive
              </h1>
              <p className="text-xs text-slate-300 mt-0.5 truncate">
                DMS for scanned files
              </p>
            </div>
          </button>

          {/* Right Controls: Google Sign-In + Top-Right Gear Popout Profile Menu */}
          <div className="flex items-center gap-2.5 shrink-0">
            {!firebaseUser && (
              <button
                type="button"
                onClick={onSignInGoogle}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-navy-800 hover:bg-navy-700 border border-navy-700 text-xs font-semibold text-white transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5 text-amber-300" />
                <span>Sign in</span>
              </button>
            )}

            <div className="relative" ref={wrapperRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label="Account & Profile Settings"
                aria-expanded={menuOpen}
                className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 flex items-center justify-center shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer"
              >
                <Settings className="w-5 h-5" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2.5 w-72 bg-white rounded-2xl border border-slate-200 shadow-[0_14px_34px_-6px_rgba(15,23,42,0.16)] p-4 text-slate-800 z-50">
                  <div className="flex items-center gap-3.5">
                    {firebaseUser?.photoURL ? (
                      <img
                        src={firebaseUser.photoURL}
                        alt={displayName}
                        referrerPolicy="no-referrer"
                        className="w-11 h-11 rounded-full object-cover shrink-0 border border-slate-200"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-[#7c6158] text-white flex items-center justify-center text-lg font-semibold shrink-0 select-none">
                        {avatarInitial}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold tracking-tight text-slate-900 leading-tight truncate">
                        {displayName}
                      </div>
                      <div className="text-xs text-slate-500 truncate mt-0.5">
                        {displayEmail}
                      </div>
                      <div className="text-[11px] font-medium text-slate-500 mt-0.5">
                        {role === 'superadmin' || isSuperAdmin
                          ? 'Super Admin'
                          : role === 'admin'
                            ? 'Administrator'
                            : 'User'}
                        {firebaseUser
                          ? isSuperAdmin
                            ? ' · Full Control'
                            : isCloudAdmin
                              ? ' · Cloud Admin Sync'
                              : ' · Cloud Connected'
                          : ' · Local Preview'}
                      </div>
                    </div>
                  </div>

                  <div
                    className={`mt-3 flex items-center gap-2 ${
                      !firebaseUser ? 'justify-between' : 'justify-end'
                    }`}
                  >
                    {!firebaseUser && (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onSignInGoogle();
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold transition cursor-pointer"
                      >
                        <LogIn className="w-3.5 h-3.5" />
                        <span>Sign in with Google</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onSignOut();
                      }}
                      title="Sign Out / Lock Session"
                      aria-label="Sign Out"
                      className="w-9 h-9 rounded-full bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 flex items-center justify-center transition active:scale-95 cursor-pointer shrink-0"
                    >
                      <Power className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
