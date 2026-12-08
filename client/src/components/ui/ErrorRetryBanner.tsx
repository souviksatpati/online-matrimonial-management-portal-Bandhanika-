import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface ErrorRetryBannerProps {
  message: string;
  onRetry: () => void;
  retrying?: boolean;
}

export const ErrorRetryBanner: React.FC<ErrorRetryBannerProps> = ({
  message,
  onRetry,
  retrying = false,
}) => {
  return (
    <div
      role="alert"
      className="p-5 rounded-2xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-rose-900"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-bold">Could not load this section</p>
          <p className="text-xs text-rose-800 mt-0.5">{message}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onRetry}
        disabled={retrying}
        className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-[#C81E3D] hover:bg-[#9F1239] text-white text-xs font-bold transition disabled:opacity-50 shrink-0"
      >
        <RefreshCw className={`w-3.5 h-3.5 ${retrying ? 'animate-spin' : ''}`} />
        <span>{retrying ? 'Retrying...' : 'Retry'}</span>
      </button>
    </div>
  );
};
