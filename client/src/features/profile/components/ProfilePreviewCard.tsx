import React from 'react';
import { ProfileDraft } from '../types.js';
import { ShieldCheck, MapPin, Briefcase, GraduationCap, Heart, Lock } from 'lucide-react';

interface Props {
  draft: ProfileDraft;
  viewerRole?: 'public' | 'connection' | 'self';
}

export const ProfilePreviewCard: React.FC<Props> = ({ draft, viewerRole = 'public' }) => {
  const mainPhoto = draft.photos.find((p) => p.isMain) || draft.photos[0];
  const primaryCareer = draft.careerList[0];
  const primaryEdu = draft.educationList[0];

  // Calculate age from DOB
  const calculateAge = (dobString?: string): number => {
    if (!dobString) return 24;
    const dob = new Date(dobString);
    if (isNaN(dob.getTime())) return 24;
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const m = today.getMonth() - dob.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
      age--;
    }
    return age;
  };

  const age = calculateAge(draft.dateOfBirth);

  // Field visibility checks
  const canViewCaste = viewerRole === 'self' || draft.casteVisibility === 'everyone' || (draft.casteVisibility === 'connections' && viewerRole === 'connection');
  const canViewIncome = viewerRole === 'self' || (!primaryCareer?.revealIncomeToAcceptedOnly && draft.incomeVisibility === 'everyone') || viewerRole === 'connection';
  const canViewFamily = viewerRole === 'self' || draft.familyVisibility === 'everyone' || (draft.familyVisibility === 'connections' && viewerRole === 'connection');

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-md overflow-hidden text-left">
      {/* Top Banner & Avatar Header */}
      <div className="relative bg-gradient-to-r from-rose-900 via-rose-800 to-amber-900 p-6 text-white">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
          {/* Main Avatar Photo */}
          <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden bg-slate-200 border-2 border-white/80 shadow-md shrink-0">
            {mainPhoto ? (
              <img
                src={mainPhoto.dataUrl}
                alt={draft.fullName}
                className={`w-full h-full object-cover ${mainPhoto.isBlurred && viewerRole === 'public' ? 'filter blur-md' : ''}`}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-rose-100 text-rose-700 font-bold text-2xl">
                {draft.fullName ? draft.fullName.charAt(0).toUpperCase() : 'B'}
              </div>
            )}
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-xl font-bold tracking-tight">{draft.fullName || 'Bandhanika Applicant'}</h3>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Contact Verified</span>
              </span>
            </div>

            <p className="text-xs text-rose-200 font-mono">
              ID: {draft.matrimonyId || 'MTRHDEV001'} &middot; {age} Yrs &middot; {draft.heightCm} cm ({draft.heightFtIn || "5'6\""})
            </p>

            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-200 pt-1">
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-rose-300" />
                {draft.city || 'Kolkata'}, {draft.state || 'West Bengal'}
              </span>
              <span className="flex items-center gap-1">
                <Briefcase className="w-3.5 h-3.5 text-amber-300" />
                {primaryCareer ? primaryCareer.designation : 'Professional'}
              </span>
              <span className="flex items-center gap-1">
                <GraduationCap className="w-3.5 h-3.5 text-emerald-300" />
                {primaryEdu ? primaryEdu.degree : 'Graduate'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Body Details */}
      <div className="p-6 space-y-6 text-xs text-slate-700">
        {/* About Me */}
        {draft.aboutYourself && (
          <div>
            <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] mb-1.5 flex items-center gap-1.5">
              <Heart className="w-3.5 h-3.5 text-rose-600" /> About Me
            </h4>
            <p className="text-slate-600 text-sm leading-relaxed bg-slate-50 p-3.5 rounded-xl border border-slate-200/60">
              {draft.aboutYourself}
            </p>
          </div>
        )}

        {/* Quick Facts Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 border-t border-slate-100 pt-4">
          <div>
            <span className="text-slate-400 block text-[11px]">Marital Status</span>
            <span className="font-semibold text-slate-800 capitalize">
              {draft.maritalStatus ? draft.maritalStatus.replace('_', ' ') : 'Never Married'}
            </span>
          </div>

          <div>
            <span className="text-slate-400 block text-[11px]">Religion &amp; Mother Tongue</span>
            <span className="font-semibold text-slate-800 capitalize">
              {draft.religion} ({draft.motherTongue})
            </span>
          </div>

          <div>
            <span className="text-slate-400 block text-[11px]">Caste &amp; Community</span>
            {canViewCaste ? (
              <span className="font-semibold text-slate-800">
                {draft.caste || 'Open / Not specified'}
              </span>
            ) : (
              <span className="text-slate-400 italic flex items-center gap-1">
                <Lock className="w-3 h-3" /> Visible to connections
              </span>
            )}
          </div>

          <div>
            <span className="text-slate-400 block text-[11px]">Diet &amp; Lifestyle</span>
            <span className="font-semibold text-slate-800 capitalize">
              {draft.diet?.replace('_', ' ')}
            </span>
          </div>

          <div>
            <span className="text-slate-400 block text-[11px]">Annual Income</span>
            {canViewIncome && primaryCareer?.annualIncome ? (
              <span className="font-semibold text-emerald-700 font-mono">
                {primaryCareer.annualIncome} (Self-declared)
              </span>
            ) : (
              <span className="text-slate-400 italic flex items-center gap-1">
                <Lock className="w-3 h-3" /> Visible to connections
              </span>
            )}
          </div>

          <div>
            <span className="text-slate-400 block text-[11px]">Family Structure</span>
            {canViewFamily ? (
              <span className="font-semibold text-slate-800 capitalize">
                {draft.familyType} &middot; {draft.familyValues}
              </span>
            ) : (
              <span className="text-slate-400 italic flex items-center gap-1">
                <Lock className="w-3 h-3" /> Private
              </span>
            )}
          </div>
        </div>

        {/* Hobbies Badges */}
        {draft.hobbies && draft.hobbies.length > 0 && (
          <div className="border-t border-slate-100 pt-4">
            <span className="text-slate-400 block text-[11px] mb-2 font-medium">Hobbies &amp; Interests</span>
            <div className="flex flex-wrap gap-1.5">
              {draft.hobbies.map((h) => (
                <span
                  key={h}
                  className="px-2.5 py-1 rounded-md bg-rose-50 text-rose-700 font-medium text-[11px]"
                >
                  {h}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
