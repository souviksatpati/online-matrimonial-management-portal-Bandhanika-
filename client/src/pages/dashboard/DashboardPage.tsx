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

  // Open wizard when signaled by header button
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

  // Keyboard accessibility: Escape collapses back to compact card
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

  // Focus management: move focus into the card when expanded
  useEffect(() => {
    if (isExpanded) {
      cardRef.current?.focus();
    }
  }, [isExpanded]);

  if (!user) return null;

  const isPublishedState = ['published_preview', 'ACTIVE', 'PENDING_APPROVAL', 'APPROVED'].includes(draft.profileStatus);
  const isEditing = isPublishedState || draft.completenessPercent === 100;
  const buttonLabel = isEditing
    ? 'Edit Your Details'
    : draft.completenessPercent > 0
      ? `Continue Your Details (${draft.completenessPercent}%)`
      : 'Enter Your Details';

  const statusLabel =
    draft.profileStatus === 'ACTIVE'
      ? 'Active'
      : draft.profileStatus === 'PENDING_APPROVAL'
        ? 'Pending Approval'
        : draft.profileStatus === 'published_preview'
          ? 'Published (Preview)'
          : 'Draft saved';

  return (
    <div className="relative w-full h-[100svh] min-h-[100vh] overflow-hidden bg-[#1b050c]">
      {/* ─── Full-Bleed Background Image: sec.png ───────────────────────── */}
      <picture>
        <source srcSet={secBannerWebp} type="image/webp" />
        <img
          src={secBannerPng}
          alt="Bandhanika — Marriage is not about age, it's about finding the Right person"
          fetchPriority="high"
          width={2752}
          height={1536}
          className="absolute inset-0 w-full h-full object-cover object-[50%_top] sm:object-[52%_top] md:object-[54%_top] lg:object-[56%_top] xl:object-[center_top] select-none pointer-events-none"
        />
      </picture>

      {/* ─── Details Entry Card at Lower-Left ────────────────────────── */}
      <div
        id="details-panel"
        ref={cardRef}
        tabIndex={-1}
        role="region"
        aria-label="Profile Details"
        className={`fixed z-20 transition-all duration-300 ease-out motion-reduce:transition-none
          ${isExpanded
            ? 'bottom-4 left-4 right-4 sm:right-auto sm:bottom-6 sm:left-6 w-auto sm:w-[520px] md:w-[560px] lg:w-[580px] max-w-[calc(100vw-32px)] h-[84svh] sm:h-[calc(100svh-110px)] max-h-[720px] flex flex-col'
            : 'bottom-4 left-4 right-4 sm:right-auto sm:bottom-6 sm:left-6 w-auto sm:w-[420px] md:w-[450px] max-w-[calc(100vw-32px)]'
          }
          bg-[#FFFDF9]/92 backdrop-blur-md border border-amber-100/80 rounded-[24px] shadow-2xl shadow-rose-950/20 overflow-hidden text-slate-900 select-auto
        `}
      >
        {!isExpanded ? (
          /* Compact Card (Default) */
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center shrink-0 shadow-xs">
                <Heart className="w-5 h-5 fill-rose-100 text-rose-600" />
              </div>
              <div className="text-left">
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight leading-tight">
                  Complete your profile
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  Your contact details stay private by default.
                </p>
              </div>
            </div>

            {/* Progress Bar when draft exists */}
            {draft.completenessPercent > 0 && (
              <div className="pt-1">
                <div className="flex items-center justify-between text-xs mb-1.5 font-bold">
                  <span className="text-slate-500">{statusLabel}</span>
                  <span className="text-rose-600 font-extrabold">
                    {draft.completenessPercent}% complete
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-slate-200/80 overflow-hidden">
                  <div
                    className="h-full bg-rose-600 rounded-full transition-all duration-300"
                    style={{ width: `${draft.completenessPercent}%` }}
                  />
                </div>
              </div>
            )}

            {/* Primary Action Button */}
            <button
              ref={triggerButtonRef}
              type="button"
              id="compact-card-expand-btn"
              onClick={() => setIsExpanded(true)}
              className="w-full min-h-[48px] px-6 py-3 bg-[#C81E3D] hover:bg-[#b01633] active:bg-[#991129] text-white text-sm sm:text-base font-bold rounded-xl shadow-lg shadow-rose-950/20 hover:shadow-xl transition-all duration-200 flex items-center justify-center gap-2 focus:outline-none focus:ring-4 focus:ring-rose-500/40"
            >
              {isEditing ? <Pencil className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
              <span>{buttonLabel}</span>
            </button>
          </div>
        ) : (
          /* Expanded Card: Houses ProfileWizard with Internal Scroll & Sticky Header/Footer */
          <ProfileWizard
            initialStep={targetStep}
            onMinimise={() => {
              setIsExpanded(false);
              triggerButtonRef.current?.focus();
            }}
          />
        )}
      </div>
    </div>
  );
};
