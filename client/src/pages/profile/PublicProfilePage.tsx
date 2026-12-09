import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { discoveryService } from '../../services/discoveryService.js';
import { interactionService } from '../../services/interactionService.js';
import { api } from '../../services/api.js';
import { HeartLoader } from '../../components/ui/HeartLoader.js';
import { ArrowLeft, Bookmark, MapPin, Briefcase, GraduationCap, ShieldCheck, Users, User, Heart, ChevronLeft, ChevronRight, Flag, Ban, Sparkles } from 'lucide-react';
import { useSeoMeta } from '../../utils/useSeoMeta.js';

export const PublicProfilePage: React.FC = () => {
  const { matrimonyId } = useParams<{ matrimonyId: string }>();

  useSeoMeta({
    title: matrimonyId ? `Profile ${matrimonyId}` : 'Member Profile',
    noIndex: true,
  });
  const [profile, setProfile] = useState<any>(null);
  const [viewerStatus, setViewerStatus] = useState<string>('ACTIVE');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [interestNote, setInterestNote] = useState('');
  const [showNoteBox, setShowNoteBox] = useState(false);
  const [sendingInterest, setSendingInterest] = useState(false);
  const [interestSent, setInterestSent] = useState(false);
  const [interestFeedback, setInterestFeedback] = useState<string | null>(null);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  useEffect(() => {
    if (!matrimonyId) return;
    setLoading(true);
    Promise.all([
      discoveryService.getPublicProfile(matrimonyId),
      api.get('/profile').then((res) => res.data?.data?.status as string | undefined).catch(() => undefined),
    ])
      .then(([data, myStatus]) => {
        setProfile(data);
        if (myStatus) setViewerStatus(myStatus);
      })
      .catch((err) => setError(err?.response?.data?.error?.message || 'Profile is not available.'))
      .finally(() => setLoading(false));
  }, [matrimonyId]);

  const toggleShortlist = async () => {
    if (!profile) return;
    if (profile.isShortlisted) {
      await discoveryService.removeShortlist(profile.userId);
      setProfile({ ...profile, isShortlisted: false });
    } else {
      await discoveryService.addShortlist(profile.userId);
      setProfile({ ...profile, isShortlisted: true });
    }
  };

  const handleSendInterest = async () => {
    if (!profile || sendingInterest || interestSent) return;
    setSendingInterest(true);
    setInterestFeedback(null);
    try {
      const res = await interactionService.sendInterest(
        profile.userId,
        interestNote.trim() || undefined
      );
      setInterestSent(true);
      setShowNoteBox(false);
      setInterestFeedback(
        res.type === 'connected'
          ? 'Mutual interest! You are now connected.'
          : 'Interest sent! They will be notified.'
      );
    } catch (err: any) {
      setInterestFeedback(err?.response?.data?.error?.message || 'Could not send interest.');
    } finally {
      setSendingInterest(false);
    }
  };

  if (loading) {
    return <HeartLoader variant="page" label="Loading profile..." />;
  }

  if (error || !profile) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center space-y-4">
        <p className="text-base font-bold text-slate-800">{error || 'Profile not found.'}</p>
        <Link to="/search" className="inline-flex items-center gap-1.5 text-sm font-bold text-[#C81E3D]">
          <ArrowLeft className="w-4 h-4" /> Back to Search
        </Link>
      </div>
    );
  }

  const photos = Array.isArray(profile.photos) ? profile.photos : [];
  const mainPhoto = photos[activePhotoIdx] || photos.find((p: any) => p.isMain) || photos[0];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 md:pb-8 space-y-6">
      <Link to="/search" className="inline-flex items-center min-h-[44px] gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900">
        <ArrowLeft className="w-4 h-4" /> Back to Search
      </Link>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-3">
          {/* Left Photo Carousel Column */}
          <div
            className="bg-gradient-to-br from-rose-50 to-amber-50 p-6 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-slate-200 relative"
            onTouchStart={(e) => setTouchStartX(e.touches[0]?.clientX ?? null)}
            onTouchEnd={(e) => {
              if (touchStartX === null || photos.length <= 1) return;
              const endX = e.changedTouches[0]?.clientX ?? touchStartX;
              const diff = touchStartX - endX;
              if (diff > 40) setActivePhotoIdx((i) => (i + 1) % photos.length);
              if (diff < -40) setActivePhotoIdx((i) => (i - 1 + photos.length) % photos.length);
              setTouchStartX(null);
            }}
          >
            {mainPhoto ? (
              <div className="relative">
                <img
                  src={mainPhoto.url}
                  alt={profile.fullName}
                  className="w-56 h-56 rounded-2xl object-cover shadow-md"
                />
                {photos.length > 1 && (
                  <>
                    <button
                      type="button"
                      aria-label="Previous photo"
                      onClick={() => setActivePhotoIdx((i) => (i - 1 + photos.length) % photos.length)}
                      className="absolute left-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-white/85 text-slate-800 shadow"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next photo"
                      onClick={() => setActivePhotoIdx((i) => (i + 1) % photos.length)}
                      className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-white/85 text-slate-800 shadow"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>
            ) : (
              <div className="w-56 h-56 rounded-2xl bg-white/80 flex flex-col items-center justify-center text-rose-300 border border-rose-100">
                <User className="w-20 h-20" />
                <span className="text-xs text-slate-400 mt-1">Photo hidden or not uploaded</span>
              </div>
            )}

            {photos.length > 1 && (
              <div className="flex items-center gap-1.5 mt-3">
                {photos.map((_: any, idx: number) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`View photo ${idx + 1}`}
                    onClick={() => setActivePhotoIdx(idx)}
                    className={`h-2 rounded-full transition-all ${idx === activePhotoIdx ? 'w-5 bg-[#C81E3D]' : 'w-2 bg-rose-200'}`}
                  />
                ))}
              </div>
            )}

            {profile.verificationLevel >= 1 && (
              <span className="mt-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                <ShieldCheck className="w-4 h-4" />
                {profile.verificationLabel}
              </span>
            )}
          </div>

          {/* Right Info Column */}
          <div className="md:col-span-2 p-6 sm:p-8 space-y-6 text-left">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-extrabold text-slate-900">{profile.fullName}</h1>
                  {profile.isDemo && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-bold">
                      Demo profile
                    </span>
                  )}
                </div>
                <p className="text-sm text-slate-500 font-medium mt-0.5">
                  {profile.matrimonyId} &middot; {profile.age} yrs &middot;{' '}
                  <span className="capitalize">{profile.maritalStatus?.replace('_', ' ')}</span>
                </p>
                {profile.location && (
                  <p className="text-xs text-slate-600 flex items-center gap-1 mt-1.5">
                    <MapPin className="w-3.5 h-3.5 text-rose-600" />
                    {[profile.location.city, profile.location.district, profile.location.state, profile.location.country]
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {viewerStatus !== 'ACTIVE' ? (
                  <div className="w-full sm:w-auto flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-amber-50 border border-amber-200">
                    <button
                      type="button"
                      disabled
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold bg-slate-200 text-slate-500 cursor-not-allowed"
                    >
                      <Heart className="w-4 h-4" />
                      Send Interest
                    </button>
                    <span className="text-xs font-medium text-amber-900">
                      Publish your profile to send interests
                    </span>
                    <Link
                      to="/dashboard?wizard=true"
                      className="px-3 py-1.5 rounded-lg bg-[#C81E3D] hover:bg-[#b01633] text-white text-xs font-bold"
                    >
                      Complete and publish now
                    </Link>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={sendingInterest || interestSent}
                      onClick={handleSendInterest}
                      className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${interestSent
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#C81E3D] hover:bg-[#b01633] text-white disabled:opacity-50'
                        }`}
                    >
                      <Heart className={`w-4 h-4 ${interestSent ? 'fill-white' : ''}`} />
                      {interestSent ? 'Interest Sent' : sendingInterest ? 'Sending...' : 'Send Interest'}
                    </button>
                    {!interestSent && (
                      <button
                        type="button"
                        onClick={() => setShowNoteBox((prev) => !prev)}
                        className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                      >
                        {showNoteBox ? 'Hide Note' : '+ Note'}
                      </button>
                    )}
                  </>
                )}
                <button
                  type="button"
                  onClick={toggleShortlist}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-bold transition ${profile.isShortlisted
                    ? 'bg-rose-50 border-rose-200 text-rose-700'
                    : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                >
                  <Bookmark className={`w-4 h-4 ${profile.isShortlisted ? 'fill-rose-600' : ''}`} />
                  {profile.isShortlisted ? 'Shortlisted' : 'Shortlist'}
                </button>
              </div>
            </div>

            {showNoteBox && !interestSent && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
                <label className="block text-xs font-bold text-slate-700">
                  Optional Introduction Note (max 200 characters)
                </label>
                <textarea
                  value={interestNote}
                  onChange={(e) => setInterestNote(e.target.value.slice(0, 200))}
                  rows={2}
                  maxLength={200}
                  placeholder="Write a polite, brief introduction..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                />
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>{interestNote.length}/200 characters</span>
                  <button
                    type="button"
                    disabled={sendingInterest}
                    onClick={handleSendInterest}
                    className="px-3 py-1 rounded-lg bg-[#C81E3D] text-white font-bold hover:bg-[#b01633]"
                  >
                    Send with Note
                  </button>
                </div>
              </div>
            )}

            {interestFeedback && (
              <div
                className={`rounded-xl border px-4 py-2.5 text-xs font-semibold ${interestSent
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
                  }`}
              >
                {interestFeedback}
              </div>
            )}

            {profile.aboutYourself && (
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">About</h2>
                <p className="text-sm text-slate-700 leading-relaxed">{profile.aboutYourself}</p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 text-xs">
              <div>
                <h3 className="font-bold text-slate-800 flex items-center gap-1.5 mb-2">
                  <GraduationCap className="w-4 h-4 text-rose-600" /> Education
                </h3>
                {profile.educationList?.map((e: any) => (
                  <p key={e.id} className="text-slate-600">
                    {e.degree} — {e.college}
                  </p>
                ))}
              </div>
              <div>
                <h3 className="font-bold text-slate-800 flex items-center gap-1.5 mb-2">
                  <Briefcase className="w-4 h-4 text-rose-600" /> Career
                </h3>
                {profile.careerList?.map((c: any) => (
                  <p key={c.id} className="text-slate-600">
                    {c.designation} ({c.occupation})
                    {c.companyName ? ` at ${c.companyName}` : ''}
                    {c.annualIncome ? ` · ${c.annualIncome}` : ''}
                  </p>
                ))}
              </div>
            </div>

            {profile.family && (
              <div className="pt-2 border-t border-slate-100 text-xs">
                <h3 className="font-bold text-slate-800 flex items-center gap-1.5 mb-1.5">
                  <Users className="w-4 h-4 text-rose-600" /> Family
                </h3>
                <p className="text-slate-600 capitalize">
                  {[profile.family.familyType, profile.family.familyStatus, profile.family.familyValues]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                {profile.family.aboutFamily && <p className="text-slate-600 mt-1">{profile.family.aboutFamily}</p>}
              </div>
            )}

            {profile.partnerPreferenceSummary && (
              <div className="pt-2 border-t border-slate-100 text-xs space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-rose-600" /> Partner Preferences
                  </h3>
                  {profile.partnerPreferenceSummary.totalCriteriaCount > 0 && (
                    <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-[#C81E3D] font-bold border border-rose-200">
                      You match {profile.partnerPreferenceSummary.youMatchCount} of{' '}
                      {profile.partnerPreferenceSummary.totalCriteriaCount}
                    </span>
                  )}
                </div>
                <p className="text-slate-600">
                  Age {profile.partnerPreferenceSummary.ageMin ?? '18'}–{profile.partnerPreferenceSummary.ageMax ?? '60'}
                  {profile.partnerPreferenceSummary.heightMinCm
                    ? ` · Height ${profile.partnerPreferenceSummary.heightMinCm}–${profile.partnerPreferenceSummary.heightMaxCm} cm`
                    : ''}
                </p>
                {profile.partnerPreferenceSummary.expectations && (
                  <p className="text-slate-600">{profile.partnerPreferenceSummary.expectations}</p>
                )}
              </div>
            )}

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span>
                Contact details (phone &amp; email) stay private by default and are never shown without explicit consent after mutual acceptance.
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={async () => {
                    const reason = window.prompt('Reason for reporting this profile (e.g. spam, fake, harassment):');
                    if (!reason?.trim()) return;
                    try {
                      await api.post('/reports', {
                        reportedUserId: profile.userId,
                        category: 'other',
                        description: reason.trim(),
                      });
                      setInterestFeedback('Report submitted. Thank you for keeping Bandhanika safe.');
                    } catch {
                      setInterestFeedback('Could not submit report right now.');
                    }
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold"
                >
                  <Flag className="w-3.5 h-3.5" /> Report
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!window.confirm('Block this member? Neither of you will see each other again.')) return;
                    try {
                      await api.post(`/blocks/${profile.userId}`, { reason: 'user_blocked' });
                      setError('You have blocked this profile.');
                    } catch {
                      setInterestFeedback('Could not block this profile.');
                    }
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-700 font-semibold"
                >
                  <Ban className="w-3.5 h-3.5" /> Block
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Mobile Bottom Action Bar */}
      <div className="md:hidden fixed bottom-[calc(4.1rem+env(safe-area-inset-bottom,0px))] inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 px-3 py-2 flex items-center gap-2 shadow-lg">
        <button
          type="button"
          disabled={sendingInterest || interestSent}
          onClick={handleSendInterest}
          className={`flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${interestSent
            ? 'bg-emerald-600 text-white'
            : 'bg-[#C81E3D] hover:bg-[#b01633] text-white disabled:opacity-50'
            }`}
        >
          <Heart className={`w-4 h-4 ${interestSent ? 'fill-white' : ''}`} />
          {interestSent ? 'Interest Sent' : sendingInterest ? 'Sending...' : 'Send Interest'}
        </button>
        <button
          type="button"
          onClick={toggleShortlist}
          className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold ${profile.isShortlisted
            ? 'bg-rose-50 border-rose-200 text-rose-700'
            : 'bg-white border-slate-300 text-slate-700'
            }`}
        >
          <Bookmark className={`w-4 h-4 ${profile.isShortlisted ? 'fill-rose-600' : ''}`} />
          <span>{profile.isShortlisted ? 'Saved' : 'Shortlist'}</span>
        </button>
        {!interestSent && (
          <button
            type="button"
            onClick={() => setShowNoteBox((prev) => !prev)}
            className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 bg-white"
          >
            + Note
          </button>
        )}
      </div>
    </div>
  );
};
