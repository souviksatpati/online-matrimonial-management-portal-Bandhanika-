import React, { useState, useEffect, useRef, Suspense } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.js';
import { api } from '../../services/api.js';
import { discoveryService } from '../../services/discoveryService.js';
import { useProfileDraft } from '../../features/profile/hooks/useProfileDraft.js';
const ProfileWizard = React.lazy(() =>
  import('../../features/profile/components/ProfileWizard.js').then((m) => ({ default: m.ProfileWizard }))
);
import {
  UserPlus,
  Pencil,
  Heart,
  Users,
  Search,
  Bookmark,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import secBannerPng from '../../assets/sec.png';
import secBannerWebp from '../../assets/sec.webp';
import secMobileBannerWebp from '../../assets/sec-mobile-banner.webp';

export const DashboardPage: React.FC = () => {
  const { user, checkAuth } = useAuth();
  const { draft, loading: profileLoading } = useProfileDraft();
  const [searchParams, setSearchParams] = useSearchParams();
  const stepParam = searchParams.get('step');
  const wizardParam = searchParams.get('wizard') === 'true';
  const showPasswordSetup = searchParams.get('setupPassword') === '1' && user?.hasPassword === false;
  const [backupPw, setBackupPw] = useState('');
  const [backupPwSaving, setBackupPwSaving] = useState(false);
  const [backupPwErr, setBackupPwErr] = useState<string | null>(null);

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
    if (!user?.id) return;
    const t = window.setTimeout(() => {
      void import('../matches/MatchesPage.js');
      void import('../search/SearchPage.js');
      void discoveryService.getMatches('recommended').catch(() => { });
      void discoveryService.searchProfiles({ page: 1, limit: 12 }).catch(() => { });
    }, 800);
    return () => window.clearTimeout(t);
  }, [user?.id]);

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
  const buttonLabel = profileLoading
    ? 'Loading profile...'
    : isPublishedState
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

  const quickTiles = [
    { label: 'Matches', to: '/matches', icon: Sparkles },
    { label: 'Search', to: '/search', icon: Search },
    { label: 'Shortlist', to: '/shortlist', icon: Bookmark },
    { label: 'Interests', to: '/interests', icon: Heart },
    { label: 'Connections', to: '/connections', icon: Users },
    { label: 'Messages', to: '/connections', icon: MessageCircle },
  ];

  return (
    <div className="relative w-full h-[calc(100dvh-56px)] h-[calc(100svh-56px)] overflow-y-auto md:overflow-hidden bg-[#FFFDF9] md:bg-[#5f0c1d]">
      {/* ═══ MOBILE (< md): CROPPED BANNER + IVORY SHEET + 2-COL QUICK LINKS ═══ */}
      <div className="md:hidden pb-24">
        <div className="w-full aspect-[908/768] overflow-hidden bg-[#5f0c1d]">
          <img
            src={secMobileBannerWebp}
            alt="Bandhanika — Marriage is not about age, it's about finding the Right person"
            fetchPriority="high"
            width={908}
            height={768}
            className="w-full h-full object-cover object-left select-none pointer-events-none"
          />
        </div>

        <div className="-mt-4 relative z-10 rounded-t-3xl bg-[#FFFDF9] px-4 pt-5 pb-6 shadow-xl border-t border-amber-200/70 space-y-5 text-left">
          <div
            id="mobile-details-panel"
            className="bg-white rounded-2xl border border-amber-200/80 p-4 shadow-sm space-y-3.5"
          >
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-center shrink-0">
                <Heart className="w-5 h-5 fill-rose-100 text-rose-700" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-extrabold text-slate-900 tracking-tight leading-tight">
                  {isPublishedState ? 'Your profile is complete' : 'Complete your profile'}
                </h2>
                <p className="text-xs text-slate-700 mt-0.5 font-medium">
                  Your contact details stay private by default.
                </p>
              </div>
            </div>

            {(draft.completenessPercent > 0 || isPublishedState) && (
              <div>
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
              type="button"
              id="mobile-compact-card-expand-btn"
              onClick={() => setIsExpanded(true)}
              className="w-full min-h-[48px] px-5 py-2.5 bg-[#C81E3D] hover:bg-[#b01633] active:bg-[#991129] text-white text-sm font-bold rounded-xl shadow-md transition flex items-center justify-center gap-2 focus:outline-none focus:ring-4 focus:ring-rose-500/40"
            >
              {isPublishedState ? <Pencil className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
              <span>{buttonLabel}</span>
            </button>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1">
              Explore &amp; Connect
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              {quickTiles.map((tile) => {
                const Icon = tile.icon;
                return (
                  <Link
                    key={tile.label}
                    to={tile.to}
                    className="min-h-[56px] px-3.5 py-3 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-rose-300 hover:bg-rose-50/40 flex items-center gap-3 text-slate-800 font-bold text-sm transition"
                  >
                    <span className="w-9 h-9 rounded-xl bg-rose-50 text-[#C81E3D] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="truncate">{tile.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ═══ DESKTOP & TABLET (md+): FULL-BLEED BACKGROUND + RIGHT-SIDE CARD (Unchanged) ═══ */}
      <picture className="hidden md:block">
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

      {!isExpanded ? (
        <div
          id="details-panel"
          ref={cardRef}
          role="region"
          aria-label="Profile Details"
          className="hidden md:block fixed right-6 lg:right-10 top-1/2 -translate-y-1/2 z-20 w-[410px] lg:w-[430px] bg-[#FFFDF9]/96 backdrop-blur-md border border-amber-200/80 rounded-2xl shadow-2xl shadow-rose-950/20 overflow-hidden text-slate-900"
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
                {isPublishedState && draft.lastSavedAt && (
                  <p className="text-[11px] text-slate-500 mt-1">
                    Last updated {new Date(draft.lastSavedAt).toLocaleDateString()}
                  </p>
                )}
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
        /* ─── Full-Screen Sheet on Phones, Side Drawer on Tablet/Desktop ─── */
        <div
          id="details-panel"
          ref={cardRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-label="Profile Details Wizard"
          className="fixed inset-0 md:inset-y-0 md:right-0 md:left-auto md:top-14 z-50 md:z-30 w-full md:w-[min(640px,90vw)] h-[100dvh] md:h-[calc(100dvh-56px)] bg-[#FFFDF9] md:border-l border-amber-200 shadow-2xl flex flex-col overflow-hidden text-slate-900"
        >
          <Suspense
            fallback={
              <div className="flex-1 flex items-center justify-center text-sm text-slate-500">
                Loading details form...
              </div>
            }
          >
            <ProfileWizard
              initialStep={targetStep}
              onMinimise={() => {
                setIsExpanded(false);
                triggerButtonRef.current?.focus();
              }}
            />
          </Suspense>
        </div>
      )}

      {showPasswordSetup && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4 text-left">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">Create a backup password</h2>
              <p className="text-xs text-slate-600 mt-1">
                Optional: set a password (min 8 characters) so you can also sign in with your email and password if Google is unavailable.
              </p>
            </div>
            {backupPwErr && (
              <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                {backupPwErr}
              </p>
            )}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (backupPw.length < 8) {
                  setBackupPwErr('Password must be at least 8 characters long.');
                  return;
                }
                setBackupPwSaving(true);
                setBackupPwErr(null);
                try {
                  await api.post('/auth/set-password', { password: backupPw });
                  await checkAuth();
                  searchParams.delete('setupPassword');
                  setSearchParams(searchParams, { replace: true });
                } catch (err: any) {
                  setBackupPwErr(err?.response?.data?.error?.message || 'Could not save password.');
                } finally {
                  setBackupPwSaving(false);
                }
              }}
              className="space-y-3"
            >
              <input
                type="password"
                value={backupPw}
                onChange={(e) => setBackupPw(e.target.value)}
                minLength={8}
                placeholder="At least 8 characters"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    searchParams.delete('setupPassword');
                    setSearchParams(searchParams, { replace: true });
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Skip for now
                </button>
                <button
                  type="submit"
                  disabled={backupPwSaving || backupPw.length < 8}
                  className="px-4 py-2 rounded-xl bg-[#C81E3D] hover:bg-[#9F1239] text-white text-xs font-bold disabled:opacity-45"
                >
                  {backupPwSaving ? 'Saving...' : 'Save Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
