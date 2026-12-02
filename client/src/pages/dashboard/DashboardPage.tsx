import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.js';
import { useProfileDraft } from '../../features/profile/hooks/useProfileDraft.js';
import { ProfileWizard } from '../../features/profile/components/ProfileWizard.js';
import { UserPlus, Pencil, Heart } from 'lucide-react';
import secBannerPng from '../../assets/sec.png';
import secBannerWebp from '../../assets/sec.webp';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { draft } = useProfileDraft();
  const [searchParams] = useSearchParams();
  const stepParam = searchParams.get('step');
  const wizardParam = searchParams.get('wizard') === 'true';

  const [isExpanded, setIsExpanded] = useState<boolean>(() => {
    return wizardParam || !!stepParam;
  });

  const cardRef = useRef<HTMLDivElement>(null);
  const triggerButtonRef = useRef<HTMLButtonElement>(null);

  const targetStep = stepParam ? parseInt(stepParam, 10) : undefined;

  useEffect(() => {
    if (wizardParam || !!stepParam) {
      setIsExpanded(true);
    }
  }, [wizardParam, stepParam]);

  useEffect(() => {
    const handleOpenWizard = () => {
      setIsExpanded(true);
    };

    window.addEventListener('bandhanika:open-wizard', handleOpenWizard);

    if (window.location.hash === '#details-panel') {
      setIsExpanded(true);
    }

    return () => {
      window.removeEventListener('bandhanika:open-wizard', handleOpenWizard);
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isExpanded) {
        setIsExpanded(false);
        triggerButtonRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isExpanded]);

  useEffect(() => {
    if (isExpanded) {
      cardRef.current?.focus();
    }
  }, [isExpanded]);

  if (!user) return null;

  const isPublishedState = ['published_preview', 'ACTIVE', 'PENDING_APPROVAL', 'APPROVED'].includes(
    draft.profileStatus
  );
  const buttonLabel = isPublishedState
    ? 'Change Your Details'
    : draft.completenessPercent > 0
      ? `Continue Your Details (${draft.completenessPercent}%)`
      : 'Enter Your Details';

  const statusLabel =
    draft.profileStatus === 'ACTIVE'
      ? 'Profile active'
      : draft.profileStatus === 'PENDING_APPROVAL'
        ? 'Pending approval'
        : draft.profileStatus === 'APPROVED'
          ? 'Profile approved'
          : draft.profileStatus === 'published_preview'
            ? 'Profile confirmed'
            : 'Draft saved';

  return (
    <div className="relative w-full h-[calc(100svh-56px)] overflow-hidden bg-[#5f0c1d]">
      {/* ─── Full-Bleed Background Image: sec.png (top-left Bandhanika wordmark uncovered) ─── */}
      <picture>
        <source srcSet={secBannerWebp} type="image/webp" />
        <img
          src={secBannerPng}
          alt="Bandhanika — Marriage is not about age, it's about finding the Right person"
          fetchPriority="high"
          width={2752}
          height={1536}
          className="absolute inset-0 w-full h-full object-cover object-left-top select-none pointer-events-none"
        />
      </picture>

      {/* ─── Compact Details Card on the RIGHT (Over Empty Peach Area) ─── */}
      {!isExpanded ? (
        <div
          id="details-panel"
          ref={cardRef}
          role="region"
          aria-label="Profile Details"
          className="fixed right-4 sm:right-6 lg:right-10 top-1/2 -translate-y-1/2 z-20 w-[calc(100vw-32px)] sm:w-[410px] md:w-[430px] bg-[#FFFDF9]/96 backdrop-blur-md border border-amber-200/80 rounded-2xl shadow-2xl shadow-rose-950/20 overflow-hidden text-slate-900"
        >
          <div className="p-5 sm:p-6 space-y-4 text-left">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-center shrink-0">
                <Heart className="w-5 h-5 fill-rose-100 text-rose-700" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 tracking-tight leading-tight">
                  {isPublishedState ? 'Your Matrimonial Profile' : 'Complete your profile'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-700 mt-0.5 font-medium">
                  Your contact details stay private by default.
                </p>
              </div>
            </div>

            {(draft.completenessPercent > 0 || isPublishedState) && (
              <div className="pt-1">
                <div className="flex items-center justify-between text-xs mb-1.5 font-bold">
                  <span className="text-slate-700">{statusLabel}</span>
                  <span className="text-rose-700 font-extrabold">
                    {draft.completenessPercent}% complete
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full bg-rose-700 rounded-full transition-all duration-300"
                    style={{ width: `${draft.completenessPercent}%` }}
                  />
                </div>
              </div>
            )}

            <button
              ref={triggerButtonRef}
              type="button"
              id="compact-card-expand-btn"
              onClick={() => setIsExpanded(true)}
              className="w-full min-h-[46px] px-5 py-2.5 bg-[#C81E3D] hover:bg-[#b01633] active:bg-[#991129] text-white text-sm sm:text-base font-bold rounded-xl shadow-md transition flex items-center justify-center gap-2 focus:outline-none focus:ring-4 focus:ring-rose-500/40"
            >
              {isPublishedState ? <Pencil className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
              <span>{buttonLabel}</span>
            </button>
          </div>
        </div>
      ) : (
        /* ─── Right-Side Drawer (Full Height Under Header, min(640px, 92vw)) ─── */
        <div
          id="details-panel"
          ref={cardRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-label="Profile Details Wizard"
          className="fixed right-0 top-14 bottom-0 z-30 w-[min(640px,92vw)] bg-[#FFFDF9] border-l border-amber-200 shadow-2xl flex flex-col overflow-hidden text-slate-900"
        >
          <ProfileWizard
            initialStep={targetStep}
            onMinimise={() => {
              setIsExpanded(false);
              triggerButtonRef.current?.focus();
            }}
          />
        </div>
      )}
    </div>
  );
};
