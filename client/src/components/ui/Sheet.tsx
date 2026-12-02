import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** 'bottom' opens bottom sheet on phones; 'fullscreen' opens full-screen on phones */
  mobileVariant?: 'bottom' | 'fullscreen';
  desktopWidthClass?: string;
}

export const Sheet: React.FC<SheetProps> = ({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  mobileVariant = 'fullscreen',
  desktopWidthClass = 'md:max-w-[560px]',
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const mobileShell =
    mobileVariant === 'bottom'
      ? 'inset-x-0 bottom-0 max-h-[90dvh] rounded-t-2xl md:inset-y-0 md:right-0 md:left-auto md:max-h-none md:rounded-none md:rounded-l-2xl'
      : 'inset-0 md:inset-y-0 md:right-0 md:left-auto md:rounded-l-2xl';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={`fixed ${mobileShell} w-full ${desktopWidthClass} bg-white shadow-2xl flex flex-col overflow-hidden`}
        style={{ height: mobileVariant === 'fullscreen' ? '100dvh' : undefined }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 px-4 sm:px-6 py-3.5 border-b border-slate-200 bg-white flex items-center justify-between gap-3 pt-safe">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 truncate">{title}</h2>
            {subtitle && <p className="text-xs text-slate-500 truncate">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 min-w-0">{children}</div>

        {footer && (
          <div className="shrink-0 px-4 sm:px-6 py-3 border-t border-slate-200 bg-white pb-safe">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
