import React, { useState } from 'react';
import { ProfileDraft } from '../types.js';
import { ProfilePreviewCard } from '../components/ProfilePreviewCard.js';
import { CheckCircle2, AlertTriangle, ShieldCheck, Eye, Sparkles } from 'lucide-react';

interface Props {
  draft: ProfileDraft;
  updateField: <K extends keyof ProfileDraft>(field: K, value: ProfileDraft[K]) => void;
  goToStep: (step: number) => void;
  saveNow: () => Promise<void>;
  publishProfile: () => Promise<boolean>;
  errors: Record<string, string>;
}

export const Step7Review: React.FC<Props> = ({
  draft,
  updateField,
  goToStep,
  saveNow,
  publishProfile,
  errors,
}) => {
  const [published, setPublished] = useState(
    ['published_preview', 'ACTIVE', 'PENDING_APPROVAL', 'APPROVED'].includes(draft.profileStatus)
  );
  const [publishing, setPublishing] = useState(false);
  const [publishMessage, setPublishMessage] = useState<string | null>(null);

  // Incomplete fields checklist
  const checklist = [
    {
      id: 'personal',
      title: 'Personal Info & Bio',
      step: 1,
      complete: !!(draft.aboutYourself && draft.aboutYourself.trim().length >= 20 && draft.maritalStatus && draft.religion),
      detail: 'Add a 20+ character bio and personal lifestyle details',
    },
    {
      id: 'career',
      title: 'Education & Career',
      step: 2,
      complete: draft.educationList.length > 0 && draft.careerList.length > 0 && !!draft.careerList[0].designation,
      detail: 'Add your qualification and employment information',
    },
    {
      id: 'family',
      title: 'Family Details',
      step: 3,
      complete: !!(draft.familyType && draft.familyStatus && draft.familyValues),
      detail: 'Specify family values and structure',
    },
    {
      id: 'address',
      title: 'Location & Residence',
      step: 4,
      complete: !!(draft.country && draft.state && draft.city),
      detail: 'Confirm your current city & district',
    },
    {
      id: 'preferences',
      title: 'Partner Expectations',
      step: 5,
      complete: !!(draft.partnerAgeMin && draft.partnerAgeMax && draft.partnerReligions.length > 0),
      detail: 'Define your desired age range and partner preferences',
    },
    {
      id: 'photos',
      title: 'Profile Photos',
      step: 6,
      complete: draft.photos.length > 0,
      detail: 'Upload at least one photograph (EXIF metadata stripped)',
    },
  ];

  const handlePublish = async () => {
    if (!draft.accuracyConfirmed) return;
    setPublishing(true);
    try {
      const ok = await publishProfile();
      if (ok) {
        setPublished(true);
        setPublishMessage('Your profile is now saved and published! You can browse matches and send interests.');
      }
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* ─── Header & Success Alert ──────────────────────────────────── */}
      <div>
        <div className="flex items-center gap-2 border-b border-slate-200/80 pb-3 mb-4">
          <Eye className="w-5 h-5 text-rose-600" />
          <h3 className="text-base font-bold text-slate-900">Review &amp; Publish Profile</h3>
        </div>

        {published ? (
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 space-y-1">
            <div className="flex items-center gap-2 font-bold text-sm">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <span>
                {draft.profileStatus === 'PENDING_APPROVAL'
                  ? 'Status: Submitted for Approval'
                  : 'Status: Published & Active'}
              </span>
            </div>
            <p className="text-xs text-emerald-800">
              {publishMessage || 'Your profile is active and ready for matrimonial matching.'}
            </p>
          </div>
        ) : (
          <p className="text-xs text-slate-600">
            Preview how your profile will appear to other verified members on Bandhanika. Private fields are hidden according to your settings.
          </p>
        )}
      </div>

      {/* ─── Realistic Profile Preview Card ───────────────────────────── */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Public Member View Preview
          </span>
          <span className="text-[11px] text-emerald-700 font-semibold bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
            Privacy Filter Active
          </span>
        </div>
        <ProfilePreviewCard draft={draft} viewerRole="public" />
      </div>

      {/* ─── Incomplete Fields Checklist ─────────────────────────────── */}
      <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">
            Profile Completion Checklist
          </h4>
          <span className="text-xs font-bold text-rose-700">
            {draft.completenessPercent}% Complete
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          {checklist.map((item) => (
            <div
              key={item.id}
              className={`p-3 rounded-xl border flex items-start justify-between gap-3 text-xs ${item.complete ? 'bg-white border-slate-200' : 'bg-amber-50/70 border-amber-200/80'
                }`}
            >
              <div className="flex items-start gap-2.5">
                {item.complete ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                )}
                <div>
                  <p className="font-bold text-slate-800">{item.title}</p>
                  <p className="text-[11px] text-slate-500">{item.detail}</p>
                </div>
              </div>

              {!item.complete && (
                <button
                  type="button"
                  onClick={() => goToStep(item.step)}
                  className="text-xs font-semibold text-rose-600 hover:text-rose-800 shrink-0 inline-flex items-center gap-0.5"
                >
                  <span>Fix</span> &rarr;
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* ─── DPDP Privacy Summary ────────────────────────────────────── */}
      <div className="p-4 rounded-xl bg-slate-100/80 border border-slate-200 text-xs text-slate-700 space-y-2">
        <div className="flex items-center gap-2 font-bold text-slate-900">
          <ShieldCheck className="w-4 h-4 text-rose-600" />
          <span>Bandhanika Privacy Guarantee</span>
        </div>
        <ul className="list-disc list-inside space-y-1 text-slate-600 pl-1 text-[11px] leading-relaxed">
          <li>Your phone number and email address are never displayed publicly.</li>
          <li>Photos are stripped of all EXIF location tags and can be blurred until mutual interest is accepted.</li>
          <li>Income details are self-declared and only shown according to your selected privacy controls.</li>
          <li>You can edit or withdraw your matrimonial profile draft at any time.</li>
        </ul>
      </div>

      {/* ─── Mandatory Confirmation Checkbox ─────────────────────────── */}
      <div className="p-4 bg-white rounded-xl border border-slate-300">
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={draft.accuracyConfirmed}
            onChange={(e) => updateField('accuracyConfirmed', e.target.checked)}
            className="mt-1 rounded text-rose-600 focus:ring-rose-500 h-4 w-4 shrink-0"
          />
          <span className="text-xs text-slate-800 leading-relaxed">
            <span className="font-bold">Applicant Declaration:</span> I confirm that all information provided in this profile is accurate, truthful, and authentic.
            I understand that Bandhanika enforces zero tolerance for fake profiles, impersonation, broker interference, or dowry demands.
          </span>
        </label>
        {errors['accuracyConfirmed'] && (
          <p className="text-xs text-rose-600 mt-2">{errors['accuracyConfirmed']}</p>
        )}
      </div>

      {/* ─── Server / Validation Errors ────────────────────────────── */}
      {Object.keys(errors).length > 0 && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs space-y-1">
          <p className="font-bold">Could not publish profile yet:</p>
          <ul className="list-disc pl-4 space-y-0.5">
            {Object.entries(errors).map(([field, message]) => (
              <li key={field}>{message}</li>
            ))}
          </ul>
        </div>
      )}

      {/* ─── Action Buttons ─────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={saveNow}
          className="w-full sm:w-auto px-6 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs sm:text-sm rounded-xl transition"
        >
          Save as Draft
        </button>

        <button
          type="button"
          onClick={handlePublish}
          disabled={!draft.accuracyConfirmed || publishing}
          className={`w-full sm:w-auto px-8 py-3 rounded-xl font-bold text-sm text-white shadow-md transition flex items-center justify-center gap-2 ${!draft.accuracyConfirmed || publishing
            ? 'bg-slate-300 cursor-not-allowed'
            : 'bg-rose-600 hover:bg-rose-700 shadow-rose-900/30'
            }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>{publishing ? 'Publishing Profile...' : 'Publish Profile'}</span>
        </button>
      </div>
    </div>
  );
};
