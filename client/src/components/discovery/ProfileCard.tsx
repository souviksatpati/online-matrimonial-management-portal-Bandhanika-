import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { SearchCard, discoveryService } from '../../services/discoveryService.js';
import { interactionService } from '../../services/interactionService.js';
import { Bookmark, MapPin, Briefcase, GraduationCap, ShieldCheck, Sparkles, XCircle, User, Heart } from 'lucide-react';

interface Props {
  profile: SearchCard;
  matchScore?: number;
  isMutual?: boolean;
  matchedCriteria?: string[];
  isShortlisted?: boolean;
  onToggleShortlist?: (userId: string) => void;
  onNotInterested?: (userId: string) => void;
}

function formatHeight(cm: number | null): string {
  if (!cm) return '';
  const totalInches = Math.round(cm / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return `${feet}'${inches}" (${cm} cm)`;
}

export const ProfileCard: React.FC<Props> = ({
  profile,
  matchScore,
  isMutual,
  matchedCriteria,
  isShortlisted,
  onToggleShortlist,
  onNotInterested,
}) => {
  const [sendingInterest, setSendingInterest] = useState(false);
  const [interestSent, setInterestSent] = useState(false);
  const [interestMsg, setInterestMsg] = useState<string | null>(null);

  const handleSendInterest = async () => {
    if (sendingInterest || interestSent) return;
    setSendingInterest(true);
    setInterestMsg(null);
    try {
      await interactionService.sendInterest(profile.userId);
      setInterestSent(true);
      setInterestMsg('Interest sent!');
    } catch (err: any) {
      setInterestMsg(err?.response?.data?.error?.message || 'Could not send interest.');
    } finally {
      setSendingInterest(false);
    }
  };
  return (
    <div
      onMouseEnter={() => discoveryService.prefetchPublicProfile(profile.matrimonyId)}
      onTouchStart={() => discoveryService.prefetchPublicProfile(profile.matrimonyId)}
      className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition overflow-hidden flex flex-col justify-between"
    >
      <div>
        {/* Photo Header */}
        <div
          className="relative h-52 bg-gradient-to-br from-rose-50 to-amber-50 flex items-center justify-center overflow-hidden"
          style={
            profile.mainPhotoBlur
              ? { backgroundImage: `url(${profile.mainPhotoBlur})`, backgroundSize: 'cover', backgroundPosition: 'center' }
              : undefined
          }
        >
          {profile.mainPhotoUrl ? (
            <img
              src={profile.mainPhotoUrl}
              alt={profile.fullName}
              loading="lazy"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center text-rose-300">
              <User className="w-16 h-16" />
              <span className="text-[11px] font-medium text-slate-400 mt-1">Photo hidden or not uploaded</span>
            </div>
          )}

          {/* Verification Badge (Truthful) */}
          {profile.verificationLevel >= 1 && (
            <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 text-emerald-700 text-[11px] font-bold shadow-xs border border-emerald-200">
              <ShieldCheck className="w-3.5 h-3.5" />
              {profile.verificationLabel}
            </span>
          )}

          {profile.isDemo && (
            <span className="absolute bottom-2.5 left-2.5 inline-flex items-center px-2 py-0.5 rounded-full bg-amber-100/95 text-amber-800 text-[10px] font-bold border border-amber-300 shadow-xs">
              Demo profile
            </span>
          )}

          {/* Match Score Badge */}
          {matchScore !== undefined && (
            <span
              className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#C81E3D] text-white text-[11px] font-bold shadow-sm"
              title="Preference similarity, not guaranteed compatibility"
            >
              <Sparkles className="w-3 h-3" />
              {matchScore}% match{isMutual ? ' · Mutual' : ''}
            </span>
          )}
        </div>

        {/* Body */}
        <div className="p-4 space-y-2.5 text-left">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold text-slate-900 leading-tight">{profile.fullName}</h3>
              <p className="text-xs text-slate-500 font-medium">
                {profile.matrimonyId} &middot; {profile.age} yrs
                {profile.heightCm ? ` · ${formatHeight(profile.heightCm)}` : ''}
              </p>
            </div>
            {onToggleShortlist && (
              <button
                type="button"
                onClick={() => onToggleShortlist(profile.userId)}
                className={`p-2 rounded-lg border transition ${isShortlisted
                  ? 'bg-rose-50 border-rose-200 text-rose-600'
                  : 'bg-slate-50 border-slate-200 text-slate-500 hover:text-rose-600'
                  }`}
                aria-label="Toggle shortlist"
                title={isShortlisted ? 'Remove from shortlist' : 'Shortlist'}
              >
                <Bookmark className={`w-4 h-4 ${isShortlisted ? 'fill-rose-600' : ''}`} />
              </button>
            )}
          </div>

          <div className="space-y-1 text-xs text-slate-600">
            <p className="capitalize">
              {[
                profile.maritalStatus?.replace('_', ' '),
                profile.religion,
                profile.community,
                profile.motherTongue,
                profile.diet?.replace('_', ' '),
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
            {profile.highestEducation && (
              <p className="flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{profile.highestEducation}</span>
              </p>
            )}
            {profile.occupation && (
              <p className="flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{profile.occupation}</span>
              </p>
            )}
            {(profile.city || profile.state) && (
              <p className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{[profile.city, profile.state].filter(Boolean).join(', ')}</span>
              </p>
            )}
            {profile.aboutExcerpt && (
              <p className="text-[11px] text-slate-500 line-clamp-2 pt-1 leading-relaxed">
                {profile.aboutExcerpt}
              </p>
            )}
          </div>

          {matchedCriteria && matchedCriteria.length > 0 && (
            <div className="pt-1 flex flex-wrap gap-1">
              {matchedCriteria.slice(0, 3).map((c) => (
                <span key={c} className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 text-[10px] font-semibold">
                  {c}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="px-4 pb-4 pt-2 space-y-2 border-t border-slate-100">
        {interestMsg && (
          <p className={`text-[11px] font-medium ${interestSent ? 'text-emerald-700' : 'text-rose-700'}`}>
            {interestMsg}
          </p>
        )}
        <div className="flex items-center gap-2">
          <Link
            to={`/profiles/${profile.matrimonyId}`}
            className="flex-1 text-center py-2 px-3 rounded-xl bg-[#C81E3D] hover:bg-[#b01633] text-white text-xs font-bold transition"
          >
            View Profile
          </Link>
          <button
            type="button"
            disabled={sendingInterest || interestSent}
            onClick={handleSendInterest}
            className={`inline-flex items-center justify-center gap-1 py-2 px-3 rounded-xl border text-xs font-bold transition ${interestSent
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'border-rose-200 bg-rose-50/70 text-[#C81E3D] hover:bg-rose-100 disabled:opacity-50'
              }`}
            title="Send Interest"
          >
            <Heart className={`w-3.5 h-3.5 ${interestSent ? 'fill-emerald-600' : ''}`} />
            {interestSent ? 'Sent' : sendingInterest ? '...' : 'Interest'}
          </button>
          {onNotInterested && (
            <button
              type="button"
              onClick={() => onNotInterested(profile.userId)}
              className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition"
              title="Not interested"
              aria-label="Not interested"
            >
              <XCircle className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
