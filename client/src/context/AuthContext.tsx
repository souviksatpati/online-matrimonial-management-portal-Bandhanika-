import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../services/api.js';
import { User } from '../types/auth.js';

export interface BootstrapData {
  profile: {
    status: string;
    completenessPercent: number;
    canPublishNow: boolean;
  };
  counts: {
    unreadNotifications: number;
    unreadMessages: number;
    shortlistCount: number;
    pendingReceivedInterests: number;
    activeConnections: number;
  };
}

interface AuthContextType {
  user: User | null;
  bootstrap: BootstrapData | null;
  loading: boolean;
  setUser: (user: User | null) => void;
  checkAuth: () => Promise<void>;
  logout: () => Promise<void>;
  requestSignOut: () => void;
  signedOutNotice: string | null;
  clearSignedOutNotice: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const AUTH_CHANNEL_NAME = 'bandhanika_auth';
const SIGNED_OUT_STORAGE_KEY = 'bandhanika:signed_out_at';
const SIGNED_IN_HINT_KEY = 'bandhanika:signed_in_hint';
export const RETURN_TO_STORAGE_KEY = 'bandhanika:return_to';

function readSignedInHint(): User | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SIGNED_IN_HINT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as User & { ok?: boolean };
    if (parsed && parsed.ok && parsed.id) {
      return parsed;
    }
  } catch {
    // Ignore invalid storage
  }
  return null;
}

function writeSignedInHint(u: User | null) {
  if (typeof window === 'undefined') return;
  try {
    if (u) {
      window.localStorage.setItem(
        SIGNED_IN_HINT_KEY,
        JSON.stringify({
          ok: true,
          id: u.id,
          matrimonyId: u.matrimonyId,
          fullName: u.fullName,
          email: '',
          mobile: '',
          gender: u.gender || '',
          verificationLevel: u.verificationLevel,
          emailVerified: u.emailVerified,
          mobileVerified: u.mobileVerified,
          accountStatus: u.accountStatus,
          hasPassword: u.hasPassword,
          hasGoogle: u.hasGoogle,
        })
      );
    } else {
      window.localStorage.removeItem(SIGNED_IN_HINT_KEY);
    }
  } catch {
    // Ignore storage error
  }
}

function clearClientAuthStorage() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(SIGNED_IN_HINT_KEY);
  const clearKeys = (storage: Storage) => {
    const keysToRemove: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (key && /draft|wizard|profile|bandhanika_cache|auth_user/i.test(key) && key !== SIGNED_OUT_STORAGE_KEY) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((k) => storage.removeItem(k));
  };
  clearKeys(window.localStorage);
  clearKeys(window.sessionStorage);
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => readSignedInHint());
  const [bootstrap, setBootstrap] = useState<BootstrapData | null>(null);
  const [loading, setLoading] = useState<boolean>(() => !readSignedInHint());
  const [reconnecting, setReconnecting] = useState<boolean>(false);
  const [confirmOpen, setConfirmOpen] = useState<boolean>(false);
  const [signingOut, setSigningOut] = useState<boolean>(false);
  const [signedOutNotice, setSignedOutNotice] = useState<string | null>(() => {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('signedOut') === '1') {
      return 'You have been signed out.';
    }
    return null;
  });

  const clearSignedOutNotice = useCallback(() => {
    setSignedOutNotice(null);
  }, []);

  const checkAuth = useCallback(async () => {
    // Development / Screenshot preview mode
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('preview') === 'signed_in') {
      setUser({
        id: 'usr_preview_applicant',
        matrimonyId: 'MTRHDEV001',
        fullName: 'Puja Satpati',
        email: 'satpatipuja0@gmail.com',
        mobile: '+919932843398',
        gender: 'female',
        dateOfBirth: '2002-09-01',
        profileFor: 'self',
        verificationLevel: 1,
        emailVerified: true,
        mobileVerified: true,
        accountStatus: 'active',
      });
      setLoading(false);
      return;
    }

    try {
      if (!readSignedInHint()) {
        setLoading(true);
      }
      const res = await api.get('/bootstrap');
      setReconnecting(false);
      const data = res.data?.data;
      if (res.data?.success && data?.member) {
        setUser(data.member);
        setBootstrap({ profile: data.profile, counts: data.counts });
        writeSignedInHint(data.member);
      } else {
        writeSignedInHint(null);
        setUser(null);
        setBootstrap(null);
      }
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 401) {
        setReconnecting(false);
        writeSignedInHint(null);
        setUser(null);
        setBootstrap(null);
        if (typeof window !== 'undefined') {
          const cur = window.location.pathname + window.location.search;
          if (cur && !cur.startsWith('/login') && !cur.startsWith('/admin') && cur !== '/') {
            try {
              window.sessionStorage.setItem(RETURN_TO_STORAGE_KEY, cur);
            } catch {
              // Ignore
            }
          }
        }
      } else {
        const path = typeof window !== 'undefined' ? window.location.pathname : '';
        const onAuthPage = path === '/login' || path.startsWith('/admin') || path === '/';
        const hasHint = Boolean(readSignedInHint());

        // Signed-out visitors or users on /login must NEVER trigger the Reconnecting banner
        if (!hasHint || onAuthPage) {
          setReconnecting(false);
          return;
        }

        // Confirm a real network outage via two consecutive /api/health checks before showing Reconnecting...
        const pingHealth = async () => {
          try {
            const h = await fetch('/api/health', {
              credentials: 'include',
              signal: AbortSignal.timeout(3000),
            });
            return h.status >= 200 && h.status < 500;
          } catch {
            return false;
          }
        };

        const firstOk = await pingHealth();
        if (!firstOk) {
          await new Promise((r) => setTimeout(r, 1000));
          const secondOk = await pingHealth();
          if (!secondOk) {
            setReconnecting(true);
            return;
          }
        }
        setReconnecting(false);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Still clear local state even if network call fails
    } finally {
      clearClientAuthStorage();
      setUser(null);
      setSignedOutNotice('You have been signed out.');

      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(SIGNED_OUT_STORAGE_KEY, String(Date.now()));
        } catch {
          // Ignore storage error
        }
        try {
          if ('BroadcastChannel' in window) {
            const bc = new BroadcastChannel(AUTH_CHANNEL_NAME);
            bc.postMessage({ type: 'SIGNED_OUT' });
            bc.close();
          }
        } catch {
          // Ignore BroadcastChannel error
        }
      }
    }
  }, []);

  const requestSignOut = useCallback(() => {
    setConfirmOpen(true);
  }, []);

  const handleConfirmSignOut = async () => {
    setSigningOut(true);
    try {
      await logout();
    } finally {
      setSigningOut(false);
      setConfirmOpen(false);
      if (typeof window !== 'undefined') {
        window.location.replace('/?signedOut=1');
      }
    }
  };

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (!reconnecting) return;
    const timer = window.setTimeout(() => {
      checkAuth();
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [reconnecting, checkAuth]);

  // Cross-tab sign-out sync + bfcache Back button protection
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleExternalSignOut = () => {
      clearClientAuthStorage();
      setUser(null);
      setSignedOutNotice('You have been signed out.');
    };

    const onStorage = (e: StorageEvent) => {
      if (e.key === SIGNED_OUT_STORAGE_KEY) {
        handleExternalSignOut();
      }
    };
    window.addEventListener('storage', onStorage);

    let bc: BroadcastChannel | null = null;
    if ('BroadcastChannel' in window) {
      bc = new BroadcastChannel(AUTH_CHANNEL_NAME);
      bc.onmessage = (evt) => {
        if (evt.data?.type === 'SIGNED_OUT') {
          handleExternalSignOut();
        }
      };
    }

    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        checkAuth();
      }
    };
    window.addEventListener('pageshow', onPageShow);

    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('pageshow', onPageShow);
      bc?.close();
    };
  }, [checkAuth]);

  return (
    <AuthContext.Provider
      value={{
        user,
        bootstrap,
        loading,
        setUser,
        checkAuth,
        logout,
        requestSignOut,
        signedOutNotice,
        clearSignedOutNotice,
      }}
    >
      {reconnecting && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[90] px-4 py-1.5 rounded-full bg-slate-900/90 text-white text-xs font-semibold shadow-lg flex items-center gap-2"
        >
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
          <span>Reconnecting...</span>
        </div>
      )}
      {children}

      {/* Global Sign-Out Confirmation Dialog */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="signout-dialog-title"
          onClick={() => !signingOut && setConfirmOpen(false)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-slate-200 p-5 sm:p-6 space-y-4 text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="signout-dialog-title" className="text-lg font-extrabold text-slate-900">
              Sign out of Bandhanika?
            </h2>
            <p className="text-sm text-slate-600">
              Your saved profile progress stays safe in your account. You can sign back in anytime.
            </p>
            <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                disabled={signingOut}
                onClick={() => setConfirmOpen(false)}
                className="w-full sm:flex-1 min-h-[48px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-bold transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={signingOut}
                onClick={handleConfirmSignOut}
                className="w-full sm:flex-1 min-h-[48px] px-4 py-2.5 rounded-xl bg-[#C81E3D] hover:bg-[#b01633] text-white text-sm font-bold transition disabled:opacity-50"
              >
                {signingOut ? 'Signing out...' : 'Sign out'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
