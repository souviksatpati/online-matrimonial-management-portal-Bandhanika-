import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../services/api.js';
import { User } from '../types/auth.js';

interface AuthContextType {
  user: User | null;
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

function clearClientAuthStorage() {
  if (typeof window === 'undefined') return;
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
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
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
      setLoading(true);
      const res = await api.get('/auth/me');
      if (res.data.success && res.data.data) {
        setUser(res.data.data);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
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
        loading,
        setUser,
        checkAuth,
        logout,
        requestSignOut,
        signedOutNotice,
        clearSignedOutNotice,
      }}
    >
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
