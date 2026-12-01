import React from 'react';
import { ProfileDraft } from '../types.js';
import { RELIGIONS } from '../../../data/reference/religions.js';
import { INDIAN_LANGUAGES } from '../../../data/reference/languages.js';
import { MIN_INCOME_PREFERENCE_RANGES } from '../../../data/reference/incomes.js';
import { PreferencePrioritySelect } from '../components/PreferencePrioritySelect.js';
import { ContentModerationWarning } from '../components/ContentModerationWarning.js';
import { validateContent } from '../contentModeration.js';
import { HeartHandshake, SlidersHorizontal } from 'lucide-react';

interface Props {
  draft: ProfileDraft;
  updateField: <K extends keyof ProfileDraft>(field: K, value: ProfileDraft[K]) => void;
  errors: Record<string, string>;
}

export const Step5Preferences: React.FC<Props> = ({ draft, updateField, errors }) => {
  const partnerDescIssues = validateContent(draft.partnerDescription).issues;
  const partnerExpIssues = validateContent(draft.partnerExpectations).issues;

  const toggleMultiSelect = (field: 'partnerReligions' | 'partnerMotherTongues' | 'partnerMaritalStatuses' | 'partnerEducations' | 'partnerDiet', item: string) => {
    const list = draft[field] || [];
    if (list.includes(item)) {
      updateField(field, list.filter((i) => i !== item));
    } else {
      updateField(field, [...list, item]);
    }
  };

  const maritalOptions = [
    { value: 'never_married', label: 'Never Married' },
    { value: 'divorced', label: 'Divorced' },
    { value: 'widowed', label: 'Widowed' },
    { value: 'separated', label: 'Separated' },
  ];

  const dietOptions = ['vegetarian', 'non_vegetarian', 'eggetarian', 'vegan', 'jain'];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 border-b border-slate-200/80 pb-3">
        <HeartHandshake className="w-5 h-5 text-rose-600" />
        <h3 className="text-base font-bold text-slate-900">Partner Expectations &amp; Preferences</h3>
      </div>

      <p className="text-xs text-slate-500">
        Choose your desired match criteria. For every preference, specify whether it is a strict{' '}
        <span className="font-semibold text-rose-600">"Must have"</span>, a flexible{' '}
        <span className="font-semibold text-amber-700">"Preferred"</span>, or{' '}
        <span className="font-semibold text-slate-700">"No preference"</span>.
      </p>

      {/* ─── Age Range & Priority ────────────────────────────────────── */}
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
        <PreferencePrioritySelect
          value={draft.partnerAgePriority}
          onChange={(val) => updateField('partnerAgePriority', val)}
          label="Partner Age Range Priority"
        />
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="partnerAgeMin" className="block text-xs font-semibold text-slate-700 mb-1">
              Minimum Age: <span className="text-rose-600 font-bold">{draft.partnerAgeMin} years</span>
            </label>
            <input
              type="range"
              id="partnerAgeMin"
              min="18"
              max="65"
              value={draft.partnerAgeMin}
              onChange={(e) => updateField('partnerAgeMin', parseInt(e.target.value))}
              className="w-full accent-rose-600 cursor-pointer"
            />
          </div>
          <div>
            <label htmlFor="partnerAgeMax" className="block text-xs font-semibold text-slate-700 mb-1">
              Maximum Age: <span className="text-rose-600 font-bold">{draft.partnerAgeMax} years</span>
            </label>
            <input
              type="range"
              id="partnerAgeMax"
              min="18"
              max="75"
              value={draft.partnerAgeMax}
              onChange={(e) => updateField('partnerAgeMax', parseInt(e.target.value))}
              className="w-full accent-rose-600 cursor-pointer"
            />
          </div>
        </div>
        {errors['partnerAgeMax'] && (
          <p className="text-xs text-rose-600 mt-1">{errors['partnerAgeMax']}</p>
        )}
      </div>

      {/* ─── Height Range & Priority ─────────────────────────────────── */}
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
        <PreferencePrioritySelect
          value={draft.partnerHeightPriority}
          onChange={(val) => updateField('partnerHeightPriority', val)}
          label="Partner Height Priority"
        />
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="partnerHeightMinCm" className="block text-xs font-semibold text-slate-700 mb-1">
              Min Height: <span className="text-rose-600 font-bold">{draft.partnerHeightMinCm} cm</span>
            </label>
            <input
              type="range"
              id="partnerHeightMinCm"
              min="130"
              max="210"
              value={draft.partnerHeightMinCm}
              onChange={(e) => updateField('partnerHeightMinCm', parseInt(e.target.value))}
              className="w-full accent-rose-600 cursor-pointer"
            />
          </div>
          <div>
            <label htmlFor="partnerHeightMaxCm" className="block text-xs font-semibold text-slate-700 mb-1">
              Max Height: <span className="text-rose-600 font-bold">{draft.partnerHeightMaxCm} cm</span>
            </label>
            <input
              type="range"
              id="partnerHeightMaxCm"
              min="130"
              max="220"
              value={draft.partnerHeightMaxCm}
              onChange={(e) => updateField('partnerHeightMaxCm', parseInt(e.target.value))}
              className="w-full accent-rose-600 cursor-pointer"
            />
          </div>
        </div>
        {errors['partnerHeightMaxCm'] && (
          <p className="text-xs text-rose-600 mt-1">{errors['partnerHeightMaxCm']}</p>
        )}
      </div>

      {/* ─── Religion Preference ─────────────────────────────────────── */}
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
        <PreferencePrioritySelect
          value={draft.partnerReligionPriority}
          onChange={(val) => updateField('partnerReligionPriority', val)}
          label="Religion Preference Priority"
        />
        <div className="flex flex-wrap gap-2 pt-1">
          {RELIGIONS.map((rel) => {
            const isSelected = draft.partnerReligions?.includes(rel.value);
            return (
              <button
                key={rel.value}
                type="button"
                onClick={() => toggleMultiSelect('partnerReligions', rel.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                  isSelected
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {rel.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ─── Mother Tongue Preference ────────────────────────────────── */}
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
        <PreferencePrioritySelect
          value={draft.partnerMotherTonguePriority}
          onChange={(val) => updateField('partnerMotherTonguePriority', val)}
          label="Mother Tongue Priority"
        />
        <div className="flex flex-wrap gap-2 pt-1">
          {INDIAN_LANGUAGES.slice(0, 12).map((lang) => {
            const isSelected = draft.partnerMotherTongues?.includes(lang);
            return (
              <button
                key={lang}
                type="button"
                onClick={() => toggleMultiSelect('partnerMotherTongues', lang)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                  isSelected
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {lang}
              </button>
            );
          })}
        </div>
      </div>

      {/* ─── Marital Status Preference ───────────────────────────────── */}
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
        <PreferencePrioritySelect
          value={draft.partnerMaritalPriority}
          onChange={(val) => updateField('partnerMaritalPriority', val)}
          label="Marital Status Preference"
        />
        <div className="flex flex-wrap gap-2 pt-1">
          {maritalOptions.map((opt) => {
            const isSelected = draft.partnerMaritalStatuses?.includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => toggleMultiSelect('partnerMaritalStatuses', opt.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                  isSelected
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ─── Diet Preference ────────────────────────────────────────── */}
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
        <PreferencePrioritySelect
          value={draft.partnerDietPriority}
          onChange={(val) => updateField('partnerDietPriority', val)}
          label="Diet Preference Priority"
        />
        <div className="flex flex-wrap gap-2 pt-1">
          {dietOptions.map((diet) => {
            const isSelected = draft.partnerDiet?.includes(diet);
            return (
              <button
                key={diet}
                type="button"
                onClick={() => toggleMultiSelect('partnerDiet', diet)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition ${
                  isSelected
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {diet.replace('_', ' ')}
              </button>
            );
          })}
        </div>
      </div>

      {/* ─── Minimum Income Expectation ──────────────────────────────── */}
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
        <PreferencePrioritySelect
          value={draft.partnerIncomePriority}
          onChange={(val) => updateField('partnerIncomePriority', val)}
          label="Annual Income Minimum"
        />
        <select
          value={draft.partnerMinIncome}
          onChange={(e) => updateField('partnerMinIncome', e.target.value)}
          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white font-medium"
        >
          {MIN_INCOME_PREFERENCE_RANGES.map((inc) => (
            <option key={inc} value={inc}>
              {inc}
            </option>
          ))}
        </select>
      </div>

      {/* ─── Additional Match Filter Toggles ─────────────────────────── */}
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
        <div className="flex items-center gap-2 mb-2 font-bold text-xs text-slate-800">
          <SlidersHorizontal className="w-4 h-4 text-rose-600" />
          <span>Special Matching Filters</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-700">
          <label className="flex items-center gap-2.5 p-2 bg-white rounded-lg border border-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.partnerVerifiedOnly}
              onChange={(e) => updateField('partnerVerifiedOnly', e.target.checked)}
              className="rounded text-rose-600 focus:ring-rose-500"
            />
            <span>Show verified profiles only</span>
          </label>

          <label className="flex items-center gap-2.5 p-2 bg-white rounded-lg border border-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.partnerPhotoOnly}
              onChange={(e) => updateField('partnerPhotoOnly', e.target.checked)}
              className="rounded text-rose-600 focus:ring-rose-500"
            />
            <span>Show profiles with photo only</span>
          </label>

          <label className="flex items-center gap-2.5 p-2 bg-white rounded-lg border border-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.partnerExcludeSameGotra}
              onChange={(e) => updateField('partnerExcludeSameGotra', e.target.checked)}
              className="rounded text-rose-600 focus:ring-rose-500"
            />
            <span>Exclude profiles with same gotra</span>
          </label>
        </div>
      </div>

      {/* ─── Desired Life Partner Description (Free text with moderation) ─ */}
      <div>
        <label htmlFor="partnerDescription" className="block text-xs font-semibold text-slate-700 mb-1">
          Desired Life Partner Description (Optional, max 500 chars)
        </label>
        <textarea
          id="partnerDescription"
          rows={3}
          maxLength={500}
          placeholder="Describe your ideal partner's nature, compatibility expectations, personality, and values..."
          value={draft.partnerDescription || ''}
          onChange={(e) => updateField('partnerDescription', e.target.value)}
          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-rose-500 bg-white"
        />
        <ContentModerationWarning issues={partnerDescIssues} />
        {partnerExpIssues.length > 0 && <ContentModerationWarning issues={partnerExpIssues} />}
      </div>
    </div>
  );
};
