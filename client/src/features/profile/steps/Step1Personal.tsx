import React from 'react';
import { ProfileDraft } from '../types.js';
import { RELIGIONS } from '../../../data/reference/religions.js';
import { INDIAN_LANGUAGES } from '../../../data/reference/languages.js';
import { FieldVisibilitySelect } from '../components/FieldVisibilitySelect.js';
import { ContentModerationWarning } from '../components/ContentModerationWarning.js';
import { validateContent } from '../contentModeration.js';
import { LockedRegistrationFields } from '../components/LockedRegistrationFields.js';

interface Props {
  draft: ProfileDraft;
  updateField: <K extends keyof ProfileDraft>(field: K, value: ProfileDraft[K]) => void;
  errors: Record<string, string>;
}

export const Step1Personal: React.FC<Props> = ({ draft, updateField, errors }) => {
  const selectedReligion = RELIGIONS.find((r) => r.value === draft.religion);
  const isSeparatedOrWidowed = ['divorced', 'widowed', 'separated'].includes(draft.maritalStatus);

  // Moderation checks for bio
  const bioIssues = validateContent(draft.aboutYourself).issues;
  const lifestyleIssues = validateContent(draft.lifestyleDescription).issues;

  // Height convert helper (cm to ft/in)
  const formatHeight = (cm: number | null) => {
    if (!cm) return '';
    const totalInches = cm / 2.54;
    const feet = Math.floor(totalInches / 12);
    const inches = Math.round(totalInches % 12);
    return `${feet}'${inches}" (${cm} cm)`;
  };

  const commonHobbies = [
    'Cooking & Baking',
    'Traveling & Exploring',
    'Reading & Literature',
    'Music & Singing',
    'Photography',
    'Fitness & Gym',
    'Yoga & Meditation',
    'Movies & Web Series',
    'Gardening',
    'Art & Painting',
    'Sports & Cricket',
    'Dancing',
  ];

  const toggleHobby = (hobby: string) => {
    const list = draft.hobbies || [];
    if (list.includes(hobby)) {
      updateField('hobbies', list.filter((h) => h !== hobby));
    } else {
      updateField('hobbies', [...list, hobby]);
    }
  };

  return (
    <div className="space-y-6">
      {/* Identity & Contact Verification */}
      <LockedRegistrationFields draft={draft} updateField={updateField} />

      <div className="border-t border-slate-200/80 pt-5">
        <h3 className="text-base font-bold text-slate-900 mb-1">Personal & Marital Details</h3>
        <p className="text-xs text-slate-500 mb-4">
          All details are private by default under the DPDP Act 2023.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Marital Status */}
          <div>
            <label htmlFor="maritalStatus" className="block text-xs font-semibold text-slate-700 mb-1">
              Marital Status <span className="text-rose-500">*</span>
            </label>
            <select
              id="maritalStatus"
              value={draft.maritalStatus}
              onChange={(e) => updateField('maritalStatus', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-rose-500 bg-white"
            >
              <option value="never_married">Never Married</option>
              <option value="divorced">Divorced</option>
              <option value="widowed">Widowed</option>
              <option value="separated">Separated</option>
              <option value="other">Other</option>
            </select>
            {errors['maritalStatus'] && (
              <p className="text-xs text-rose-600 mt-1">{errors['maritalStatus']}</p>
            )}
          </div>

          {/* Conditional Children Field: Required only if divorced, widowed, or separated */}
          {isSeparatedOrWidowed && (
            <div className="p-3 rounded-lg bg-amber-50/70 border border-amber-200/80">
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-amber-900">
                  Children Details <span className="text-rose-600">*</span>
                </label>
                <FieldVisibilitySelect
                  value={draft.childrenVisibility}
                  onChange={(val) => updateField('childrenVisibility', val)}
                />
              </div>
              <div className="grid grid-cols-2 gap-2 mt-1">
                <select
                  value={draft.hasChildren || ''}
                  onChange={(e) => updateField('hasChildren', e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white focus:ring-2 focus:ring-rose-500"
                >
                  <option value="">Select option...</option>
                  <option value="no">No children</option>
                  <option value="yes_living_together">Yes (living together)</option>
                  <option value="yes_not_living">Yes (not living with me)</option>
                  <option value="prefer_not_to_say">Prefer not to say</option>
                </select>

                <input
                  type="number"
                  min="0"
                  max="10"
                  placeholder="Number of children"
                  value={draft.childrenCount || ''}
                  onChange={(e) => updateField('childrenCount', parseInt(e.target.value) || 0)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white focus:ring-2 focus:ring-rose-500"
                />
              </div>
              {errors['hasChildren'] && (
                <p className="text-xs text-rose-600 mt-1">{errors['hasChildren']}</p>
              )}
            </div>
          )}

          {/* Height */}
          <div>
            <label htmlFor="heightCm" className="block text-xs font-semibold text-slate-700 mb-1">
              Height: <span className="text-rose-600 font-bold">{formatHeight(draft.heightCm)}</span> <span className="text-rose-500">*</span>
            </label>
            <div className="flex items-center gap-3">
              <input
                type="range"
                id="heightCm"
                min="120"
                max="220"
                value={draft.heightCm || 165}
                onChange={(e) => updateField('heightCm', parseInt(e.target.value))}
                className="w-full accent-rose-600 cursor-pointer"
              />
              <span className="text-xs font-mono font-medium text-slate-600 w-16 text-right">
                {draft.heightCm || 165} cm
              </span>
            </div>
            {errors['heightCm'] && (
              <p className="text-xs text-rose-600 mt-1">{errors['heightCm']}</p>
            )}
          </div>

          {/* Weight (optional) */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="weightKg" className="text-xs font-semibold text-slate-700">
                Weight (Optional)
              </label>
              <FieldVisibilitySelect
                value={draft.weightVisibility}
                onChange={(val) => updateField('weightVisibility', val)}
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                id="weightKg"
                min="35"
                max="200"
                placeholder="e.g. 65"
                value={draft.weightKg || ''}
                onChange={(e) => updateField('weightKg', e.target.value ? parseInt(e.target.value) : null)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-rose-500 bg-white"
              />
              <span className="text-xs text-slate-500 font-medium">kg</span>
            </div>
          </div>

          {/* Religion */}
          <div>
            <label htmlFor="religion" className="block text-xs font-semibold text-slate-700 mb-1">
              Religion <span className="text-rose-500">*</span>
            </label>
            <select
              id="religion"
              value={draft.religion}
              onChange={(e) => updateField('religion', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-rose-500 bg-white"
            >
              {RELIGIONS.map((rel) => (
                <option key={rel.value} value={rel.value}>
                  {rel.label}
                </option>
              ))}
            </select>
          </div>

          {/* Mother Tongue */}
          <div>
            <label htmlFor="motherTongue" className="block text-xs font-semibold text-slate-700 mb-1">
              Mother Tongue <span className="text-rose-500">*</span>
            </label>
            <select
              id="motherTongue"
              value={draft.motherTongue}
              onChange={(e) => updateField('motherTongue', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-rose-500 bg-white"
            >
              {INDIAN_LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>

          {/* Caste / Sub-caste / Gotra (Optional, with Visibility Selector) */}
          <div className="sm:col-span-2 p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-800">
                Community, Caste &amp; Religious Details
              </span>
              <FieldVisibilitySelect
                value={draft.casteVisibility}
                onChange={(val) => updateField('casteVisibility', val)}
                label="Caste Privacy"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="caste" className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Caste (Optional)
                </label>
                <input
                  type="text"
                  id="caste"
                  placeholder="e.g. Brahmin, Kayastha, etc."
                  value={draft.caste || ''}
                  onChange={(e) => updateField('caste', e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 text-xs bg-white"
                />
              </div>

              <div>
                <label htmlFor="subCaste" className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Sub-caste / Sect
                </label>
                <input
                  type="text"
                  id="subCaste"
                  placeholder="e.g. Rarhi, Kulin, etc."
                  value={draft.subCaste || ''}
                  onChange={(e) => updateField('subCaste', e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 text-xs bg-white"
                />
              </div>

              {selectedReligion?.hasGotra && (
                <div>
                  <label htmlFor="gotra" className="block text-[11px] font-medium text-slate-600 mb-0.5">
                    Gotra (Optional)
                  </label>
                  <input
                    type="text"
                    id="gotra"
                    placeholder="e.g. Sandilya, Kashyapa"
                    value={draft.religionDetails?.gotra || ''}
                    onChange={(e) =>
                      updateField('religionDetails', {
                        ...draft.religionDetails,
                        gotra: e.target.value,
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 text-xs bg-white"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Manglik Status */}
          <div>
            <label htmlFor="manglikStatus" className="block text-xs font-semibold text-slate-700 mb-1">
              Manglik Status <span className="text-rose-500">*</span>
            </label>
            <select
              id="manglikStatus"
              value={draft.manglikStatus}
              onChange={(e) => updateField('manglikStatus', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-rose-500 bg-white"
            >
              <option value="no">Non-Manglik</option>
              <option value="yes">Manglik</option>
              <option value="anshik">Anshik Manglik</option>
              <option value="dont_know">Don't Know</option>
              <option value="not_applicable">Not Applicable</option>
            </select>
          </div>

          {/* Diet */}
          <div>
            <label htmlFor="diet" className="block text-xs font-semibold text-slate-700 mb-1">
              Diet <span className="text-rose-500">*</span>
            </label>
            <select
              id="diet"
              value={draft.diet}
              onChange={(e) => updateField('diet', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-rose-500 bg-white"
            >
              <option value="vegetarian">Vegetarian</option>
              <option value="non_vegetarian">Non-Vegetarian</option>
              <option value="eggetarian">Eggetarian</option>
              <option value="vegan">Vegan</option>
              <option value="jain">Jain Diet (No root vegetables)</option>
              <option value="other">Other</option>
            </select>
          </div>

          {/* Smoking */}
          <div>
            <label htmlFor="smoking" className="block text-xs font-semibold text-slate-700 mb-1">
              Smoking <span className="text-rose-500">*</span>
            </label>
            <select
              id="smoking"
              value={draft.smoking}
              onChange={(e) => updateField('smoking', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-rose-500 bg-white"
            >
              <option value="no">No</option>
              <option value="occasionally">Occasionally</option>
              <option value="yes">Yes</option>
              <option value="prefer_not_to_say">Prefer not to say</option>
            </select>
          </div>

          {/* Drinking */}
          <div>
            <label htmlFor="drinking" className="block text-xs font-semibold text-slate-700 mb-1">
              Drinking <span className="text-rose-500">*</span>
            </label>
            <select
              id="drinking"
              value={draft.drinking}
              onChange={(e) => updateField('drinking', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-rose-500 bg-white"
            >
              <option value="no">No</option>
              <option value="occasionally">Socially / Occasionally</option>
              <option value="yes">Regularly</option>
              <option value="prefer_not_to_say">Prefer not to say</option>
            </select>
          </div>

          {/* Blood Group */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="bloodGroup" className="text-xs font-semibold text-slate-700">
                Blood Group (Optional)
              </label>
              <FieldVisibilitySelect
                value={draft.bloodGroupVisibility}
                onChange={(val) => updateField('bloodGroupVisibility', val)}
              />
            </div>
            <select
              id="bloodGroup"
              value={draft.bloodGroup || ''}
              onChange={(e) => updateField('bloodGroup', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-rose-500 bg-white"
            >
              <option value="">Select blood group...</option>
              <option value="A+">A+</option>
              <option value="A-">A-</option>
              <option value="B+">B+</option>
              <option value="B-">B-</option>
              <option value="AB+">AB+</option>
              <option value="AB-">AB-</option>
              <option value="O+">O+</option>
              <option value="O-">O-</option>
              <option value="prefer_not_to_say">Prefer not to say</option>
            </select>
          </div>

          {/* Disability Information */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="disabilityInfo" className="text-xs font-semibold text-slate-700">
                Disability / Differently Abled
              </label>
              <FieldVisibilitySelect
                value={draft.disabilityVisibility}
                onChange={(val) => updateField('disabilityVisibility', val)}
              />
            </div>
            <select
              id="disabilityInfo"
              value={draft.disabilityInfo || 'none'}
              onChange={(e) => updateField('disabilityInfo', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-rose-500 bg-white"
            >
              <option value="none">None / Normal</option>
              <option value="physical">Physical Disability</option>
              <option value="visual">Visual Impairment</option>
              <option value="hearing">Hearing Impairment</option>
              <option value="other">Other Special Need</option>
              <option value="prefer_not_to_say">Prefer not to say</option>
            </select>
          </div>
        </div>

        {/* About Yourself (Max 500 chars with live counter & moderation) */}
        <div className="mt-5">
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="aboutYourself" className="text-xs font-semibold text-slate-700">
              About Yourself <span className="text-rose-500">*</span>
            </label>
            <span
              className={`text-xs font-mono ${
                (draft.aboutYourself?.length || 0) > 480 ? 'text-amber-600 font-bold' : 'text-slate-400'
              }`}
            >
              {draft.aboutYourself?.length || 0} / 500
            </span>
          </div>
          <textarea
            id="aboutYourself"
            rows={4}
            maxLength={500}
            placeholder="Introduce yourself, your values, background, personality, and aspirations in life..."
            value={draft.aboutYourself}
            onChange={(e) => updateField('aboutYourself', e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-rose-500 bg-white leading-relaxed"
          />
          <ContentModerationWarning issues={bioIssues} />
          {lifestyleIssues.length > 0 && <ContentModerationWarning issues={lifestyleIssues} />}
          {errors['aboutYourself'] && (
            <p className="text-xs text-rose-600 mt-1">{errors['aboutYourself']}</p>
          )}
        </div>

        {/* Hobbies & Interests */}
        <div className="mt-5">
          <label className="block text-xs font-semibold text-slate-700 mb-2">
            Hobbies &amp; Interests (Select all that apply)
          </label>
          <div className="flex flex-wrap gap-2">
            {commonHobbies.map((hobby) => {
              const active = draft.hobbies?.includes(hobby);
              return (
                <button
                  key={hobby}
                  type="button"
                  onClick={() => toggleHobby(hobby)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition ${
                    active
                      ? 'bg-rose-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {hobby}
                </button>
              );
            })}
          </div>
        </div>

        {/* Lifestyle & Horoscope Note */}
        <div className="mt-5 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            Future Horoscope &amp; Astrology (Optional)
          </h4>
          <p className="text-xs text-slate-500">
            Birth time and place stay private by default and will power our upcoming Vedic Kundali &amp; Horoscope compatibility module.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="birthTime" className="block text-[11px] font-medium text-slate-600 mb-0.5">
                Birth Time (Optional)
              </label>
              <input
                type="time"
                id="birthTime"
                value={draft.birthTime || ''}
                onChange={(e) => updateField('birthTime', e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 text-xs bg-white"
              />
            </div>
            <div>
              <label htmlFor="birthPlace" className="block text-[11px] font-medium text-slate-600 mb-0.5">
                Birth City / Place (Optional)
              </label>
              <input
                type="text"
                id="birthPlace"
                placeholder="e.g. Kolkata, West Bengal"
                value={draft.birthPlace || ''}
                onChange={(e) => updateField('birthPlace', e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 text-xs bg-white"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
