import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Alert } from '../ui/Alert.js';

interface SignInCardProps {
  compact?: boolean;
}

const ERROR_MESSAGES: Record<string, string> = {
  google_not_configured: 'Google Sign-In is not configured yet. Please add your Google keys to server/.env.',
  google_cancelled: 'Google Sign-In was cancelled.',
  google_invalid_request: 'Invalid Google Sign-In response. Please try again.',
  google_auth_failed: 'Could not verify your Google account. Please try again.',
  account_restricted: 'Your account is currently suspended, banned, or deactivated.',
  consent_required: 'Please tick both consent checkboxes before continuing with Google.',
};

export const SignInCard: React.FC<SignInCardProps> = ({ compact = false }) => {
  const [searchParams] = useSearchParams();

  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canProceed = termsAccepted && privacyAccepted;

  useEffect(() => {
    const errKey = searchParams.get('error');
    if (errKey && ERROR_MESSAGES[errKey]) {
      setError(ERROR_MESSAGES[errKey]);
    }
  }, [searchParams]);

  const handleGoogleContinue = () => {
    if (!canProceed) {
      setError('Please tick both consent checkboxes before continuing.');
      return;
    }
    setError(null);
    window.location.href = '/api/auth/google?termsAccepted=true&privacyAccepted=true';
  };

  return (
    <div className={compact ? 'space-y-3' : 'space-y-4'}>
      {error && <Alert type="error" message={error} />}

      <div className={compact ? 'space-y-2.5' : 'space-y-3'}>
        <label className="flex items-start gap-3 cursor-pointer text-left min-h-[44px] py-1.5 rounded-lg hover:bg-slate-50/70">
          <input
            type="checkbox"
            checked={termsAccepted}
            onChange={(e) => setTermsAccepted(e.target.checked)}
            className="mt-0.5 rounded text-rose-600 focus:ring-rose-500 h-5 w-5 shrink-0"
          />
          <span className="text-sm sm:text-xs text-slate-700 leading-snug">
            I agree to the{' '}
            <Link to="/terms" className="font-semibold text-rose-700 underline hover:text-rose-800">
              Terms of Service
            </Link>{' '}
            and confirm I am 18 or older and will use this platform for matrimonial purposes only.
          </span>
        </label>

        <label className="flex items-start gap-3 cursor-pointer text-left min-h-[44px] py-1.5 rounded-lg hover:bg-slate-50/70">
          <input
            type="checkbox"
            checked={privacyAccepted}
            onChange={(e) => setPrivacyAccepted(e.target.checked)}
            className="mt-0.5 rounded text-rose-600 focus:ring-rose-500 h-5 w-5 shrink-0"
          />
          <span className="text-sm sm:text-xs text-slate-700 leading-snug">
            I acknowledge the{' '}
            <Link to="/privacy" className="font-semibold text-rose-700 underline hover:text-rose-800">
              Privacy Notice
            </Link>{' '}
            under the Digital Personal Data Protection Act, 2023. My contact details remain private by default.
          </span>
        </label>
      </div>

      {/* Official Google Sign-In Button */}
      <button
        type="button"
        disabled={!canProceed}
        onClick={handleGoogleContinue}
        className="w-full min-h-[48px] py-3 px-4 border border-[#747775] bg-white hover:bg-[#f8f9fa] text-[#1f1f1f] font-medium rounded-lg text-sm flex items-center justify-center gap-3 shadow-xs transition focus:outline-none focus:ring-2 focus:ring-rose-500 disabled:opacity-45 disabled:cursor-not-allowed"
      >
        <svg className="w-[18px] h-[18px] shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
        <span>Continue with Google</span>
      </button>
    </div>
  );
};
