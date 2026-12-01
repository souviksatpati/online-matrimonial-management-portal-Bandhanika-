import React from 'react';
import { ProfileDraft } from '../types.js';
import { FieldVisibilitySelect } from '../components/FieldVisibilitySelect.js';
import { ContentModerationWarning } from '../components/ContentModerationWarning.js';
import { validateContent } from '../contentModeration.js';
import { Users2, ShieldCheck } from 'lucide-react';

interface Props {
  draft: ProfileDraft;
  updateField: <K extends keyof ProfileDraft>(field: K, value: ProfileDraft[K]) => void;
  errors: Record<string, string>;
}

export const Step3Family: React.FC<Props> = ({ draft, updateField, errors }) => {
  const familyNotesIssues = validateContent(draft.aboutFamily).issues;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-slate-200/80 pb-3">
        <div className="flex items-center gap-2">
          <Users2 className="w-5 h-5 text-rose-600" />
          <h3 className="text-base font-bold text-slate-900">Family Background</h3>
        </div>
        <FieldVisibilitySelect
          value={draft.familyVisibility}
          onChange={(val) => updateField('familyVisibility', val)}
          label="Family Details Visibility"
        />
      </div>

      <div className="p-3 bg-rose-50/70 border border-rose-200/70 rounded-xl text-xs text-rose-800 flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 text-rose-600 shrink-0" />
        <span>
          Privacy Guarantee: Bandhanika never collects or requests phone numbers or emails of family members.
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Family Type */}
        <div>
          <label htmlFor="familyType" className="block text-xs font-semibold text-slate-700 mb-1">
            Family Structure <span className="text-rose-500">*</span>
          </label>
          <select
            id="familyType"
            value={draft.familyType}
            onChange={(e) => updateField('familyType', e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
          >
            <option value="nuclear">Nuclear Family</option>
            <option value="joint">Joint Family</option>
            <option value="other">Other</option>
          </select>
        </div>

        {/* Family Status */}
        <div>
          <label htmlFor="familyStatus" className="block text-xs font-semibold text-slate-700 mb-1">
            Family Status <span className="text-rose-500">*</span>
          </label>
          <select
            id="familyStatus"
            value={draft.familyStatus}
            onChange={(e) => updateField('familyStatus', e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
          >
            <option value="Middle Class">Middle Class</option>
            <option value="Upper Middle Class">Upper Middle Class</option>
            <option value="Affluent / Rich">Affluent / High Net Worth</option>
            <option value="Modest">Modest / Simple</option>
          </select>
        </div>

        {/* Family Values */}
        <div>
          <label htmlFor="familyValues" className="block text-xs font-semibold text-slate-700 mb-1">
            Family Values <span className="text-rose-500">*</span>
          </label>
          <select
            id="familyValues"
            value={draft.familyValues}
            onChange={(e) => updateField('familyValues', e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
          >
            <option value="moderate">Moderate</option>
            <option value="traditional">Traditional</option>
            <option value="liberal">Liberal</option>
            <option value="self_described">Modern yet rooted</option>
          </select>
        </div>

        {/* Native Place */}
        <div>
          <label htmlFor="nativePlace" className="block text-xs font-semibold text-slate-700 mb-1">
            Native Ancestral Place (City / District)
          </label>
          <input
            type="text"
            id="nativePlace"
            placeholder="e.g. Midnapore, West Bengal"
            value={draft.nativePlace || ''}
            onChange={(e) => updateField('nativePlace', e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
          />
        </div>

        {/* Father's Details */}
        <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2.5">
          <h4 className="text-xs font-bold text-slate-800">Father's Information</h4>
          <div>
            <label htmlFor="fatherName" className="block text-[11px] font-medium text-slate-600 mb-0.5">
              Father's Name (Optional)
            </label>
            <input
              type="text"
              id="fatherName"
              placeholder="e.g. Subir Satpati"
              value={draft.fatherName || ''}
              onChange={(e) => updateField('fatherName', e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 text-xs bg-white"
            />
          </div>
          <div>
            <label htmlFor="fatherOccupation" className="block text-[11px] font-medium text-slate-600 mb-0.5">
              Father's Occupation
            </label>
            <input
              type="text"
              id="fatherOccupation"
              placeholder="e.g. Retired Government Officer, Businessman"
              value={draft.fatherOccupation || ''}
              onChange={(e) => updateField('fatherOccupation', e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 text-xs bg-white"
            />
          </div>
        </div>

        {/* Mother's Details */}
        <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2.5">
          <h4 className="text-xs font-bold text-slate-800">Mother's Information</h4>
          <div>
            <label htmlFor="motherName" className="block text-[11px] font-medium text-slate-600 mb-0.5">
              Mother's Name (Optional)
            </label>
            <input
              type="text"
              id="motherName"
              placeholder="e.g. Anjali Satpati"
              value={draft.motherName || ''}
              onChange={(e) => updateField('motherName', e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 text-xs bg-white"
            />
          </div>
          <div>
            <label htmlFor="motherOccupation" className="block text-[11px] font-medium text-slate-600 mb-0.5">
              Mother's Occupation
            </label>
            <input
              type="text"
              id="motherOccupation"
              placeholder="e.g. Homemaker, Teacher, Doctor"
              value={draft.motherOccupation || ''}
              onChange={(e) => updateField('motherOccupation', e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 text-xs bg-white"
            />
          </div>
        </div>

        {/* Siblings: Brothers */}
        <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
          <h4 className="text-xs font-bold text-slate-800">Brothers</h4>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="brothersCount" className="block text-[11px] text-slate-600 mb-0.5">
                Total Brothers
              </label>
              <input
                type="number"
                id="brothersCount"
                min="0"
                max="10"
                value={draft.brothersCount}
                onChange={(e) => updateField('brothersCount', parseInt(e.target.value) || 0)}
                className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 text-xs bg-white"
              />
            </div>
            <div>
              <label htmlFor="marriedBrothersCount" className="block text-[11px] text-slate-600 mb-0.5">
                Married
              </label>
              <input
                type="number"
                id="marriedBrothersCount"
                min="0"
                max="10"
                value={draft.marriedBrothersCount}
                onChange={(e) => updateField('marriedBrothersCount', parseInt(e.target.value) || 0)}
                className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 text-xs bg-white"
              />
            </div>
          </div>
          {errors['marriedBrothersCount'] && (
            <p className="text-xs text-rose-600 mt-1">{errors['marriedBrothersCount']}</p>
          )}
        </div>

        {/* Siblings: Sisters */}
        <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
          <h4 className="text-xs font-bold text-slate-800">Sisters</h4>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="sistersCount" className="block text-[11px] text-slate-600 mb-0.5">
                Total Sisters
              </label>
              <input
                type="number"
                id="sistersCount"
                min="0"
                max="10"
                value={draft.sistersCount}
                onChange={(e) => updateField('sistersCount', parseInt(e.target.value) || 0)}
                className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 text-xs bg-white"
              />
            </div>
            <div>
              <label htmlFor="marriedSistersCount" className="block text-[11px] text-slate-600 mb-0.5">
                Married
              </label>
              <input
                type="number"
                id="marriedSistersCount"
                min="0"
                max="10"
                value={draft.marriedSistersCount}
                onChange={(e) => updateField('marriedSistersCount', parseInt(e.target.value) || 0)}
                className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 text-xs bg-white"
              />
            </div>
          </div>
          {errors['marriedSistersCount'] && (
            <p className="text-xs text-rose-600 mt-1">{errors['marriedSistersCount']}</p>
          )}
        </div>
      </div>

      {/* About Family (Free text with moderation) */}
      <div className="mt-4">
        <label htmlFor="aboutFamily" className="block text-xs font-semibold text-slate-700 mb-1">
          About Your Family (Optional, max 500 chars)
        </label>
        <textarea
          id="aboutFamily"
          rows={3}
          maxLength={500}
          placeholder="Describe your family background, family culture, close-knit traditions, or values..."
          value={draft.aboutFamily || ''}
          onChange={(e) => updateField('aboutFamily', e.target.value)}
          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-rose-500 bg-white"
        />
        <ContentModerationWarning issues={familyNotesIssues} />
      </div>
    </div>
  );
};
