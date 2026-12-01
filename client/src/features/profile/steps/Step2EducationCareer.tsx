import React from 'react';
import { ProfileDraft, EducationRecord, CareerRecord } from '../types.js';
import { HIGHEST_EDUCATION_LEVELS, POPULAR_DEGREES } from '../../../data/reference/educationLevels.js';
import { EMPLOYMENT_TYPES, OCCUPATION_SECTORS } from '../../../data/reference/occupations.js';
import { ANNUAL_INCOME_RANGES } from '../../../data/reference/incomes.js';
import { FieldVisibilitySelect } from '../components/FieldVisibilitySelect.js';
import { ContentModerationWarning } from '../components/ContentModerationWarning.js';
import { validateContent } from '../contentModeration.js';
import { Plus, Trash2, GraduationCap, Briefcase, Info } from 'lucide-react';

interface Props {
  draft: ProfileDraft;
  updateField: <K extends keyof ProfileDraft>(field: K, value: ProfileDraft[K]) => void;
  errors: Record<string, string>;
}

export const Step2EducationCareer: React.FC<Props> = ({ draft, updateField, errors }) => {
  const careerNotesIssues = validateContent(draft.careerDescription).issues;

  // Education Helpers
  const addEducation = () => {
    const newEdu: EducationRecord = {
      id: `edu_${Date.now()}`,
      highestEducation: 'Bachelors / Graduate',
      degree: '',
      college: '',
      yearOfCompletion: '',
    };
    updateField('educationList', [...draft.educationList, newEdu]);
  };

  const removeEducation = (id: string) => {
    if (draft.educationList.length <= 1) return;
    updateField('educationList', draft.educationList.filter((e) => e.id !== id));
  };

  const updateEducationItem = (id: string, partial: Partial<EducationRecord>) => {
    updateField(
      'educationList',
      draft.educationList.map((item) => (item.id === id ? { ...item, ...partial } : item))
    );
  };

  // Career Helpers
  const addCareer = () => {
    const newCar: CareerRecord = {
      id: `car_${Date.now()}`,
      occupation: 'Software / Information Technology',
      employmentType: 'private',
      companyName: '',
      designation: '',
      annualIncome: '₹10 - 15 Lakhs',
      workLocation: '',
      showIndustryOnly: false,
      revealIncomeToAcceptedOnly: false,
    };
    updateField('careerList', [...draft.careerList, newCar]);
  };

  const removeCareer = (id: string) => {
    if (draft.careerList.length <= 1) return;
    updateField('careerList', draft.careerList.filter((c) => c.id !== id));
  };

  const updateCareerItem = (id: string, partial: Partial<CareerRecord>) => {
    updateField(
      'careerList',
      draft.careerList.map((item) => (item.id === id ? { ...item, ...partial } : item))
    );
  };

  return (
    <div className="space-y-8">
      {/* ─── Education Section ───────────────────────────────────────── */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-rose-600" />
            <h3 className="text-base font-bold text-slate-900">Education Details</h3>
          </div>
          <button
            type="button"
            onClick={addEducation}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Another Qualification</span>
          </button>
        </div>

        {errors['educationList'] && (
          <p className="text-xs text-rose-600 mb-2">{errors['educationList']}</p>
        )}

        <div className="space-y-4">
          {draft.educationList.map((edu, idx) => (
            <div key={edu.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 relative">
              <div className="flex items-center justify-between mb-3 border-b border-slate-200/80 pb-2">
                <span className="text-xs font-bold text-slate-700">
                  Degree / Qualification #{idx + 1}
                </span>
                {draft.educationList.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeEducation(edu.id)}
                    className="text-xs text-slate-400 hover:text-rose-600 flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor={`edu_level_${edu.id}`} className="block text-xs font-semibold text-slate-700 mb-1">
                    Highest Education Level <span className="text-rose-500">*</span>
                  </label>
                  <select
                    id={`edu_level_${edu.id}`}
                    value={edu.highestEducation}
                    onChange={(e) => updateEducationItem(edu.id, { highestEducation: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    {HIGHEST_EDUCATION_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor={`edu_deg_${edu.id}`} className="block text-xs font-semibold text-slate-700 mb-1">
                    Degree / Course <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    id={`edu_deg_${edu.id}`}
                    list="degrees-list"
                    placeholder="e.g. B.Tech in Computer Science"
                    value={edu.degree}
                    onChange={(e) => updateEducationItem(edu.id, { degree: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  />
                  <datalist id="degrees-list">
                    {POPULAR_DEGREES.map((deg) => (
                      <option key={deg} value={deg} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label htmlFor={`edu_col_${edu.id}`} className="block text-xs font-semibold text-slate-700 mb-1">
                    College / University <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    id={`edu_col_${edu.id}`}
                    placeholder="e.g. Jadavpur University, IIT Kharagpur"
                    value={edu.college}
                    onChange={(e) => updateEducationItem(edu.id, { college: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  />
                </div>

                <div>
                  <label htmlFor={`edu_yr_${edu.id}`} className="block text-xs font-semibold text-slate-700 mb-1">
                    Passing Year (Optional)
                  </label>
                  <input
                    type="number"
                    id={`edu_yr_${edu.id}`}
                    min="1980"
                    max="2030"
                    placeholder="e.g. 2022"
                    value={edu.yearOfCompletion || ''}
                    onChange={(e) => updateEducationItem(edu.id, { yearOfCompletion: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ─── Career & Income Section ─────────────────────────────────── */}
      <div className="border-t border-slate-200/80 pt-6">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-rose-600" />
            <h3 className="text-base font-bold text-slate-900">Career &amp; Professional Details</h3>
          </div>
          <button
            type="button"
            onClick={addCareer}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Employment Record</span>
          </button>
        </div>

        {errors['careerList'] && (
          <p className="text-xs text-rose-600 mb-2">{errors['careerList']}</p>
        )}

        <div className="space-y-4">
          {draft.careerList.map((car, idx) => (
            <div key={car.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                <span className="text-xs font-bold text-slate-700">
                  Career Record #{idx + 1}
                </span>
                {draft.careerList.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeCareer(car.id)}
                    className="text-xs text-slate-400 hover:text-rose-600 flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor={`car_emp_${car.id}`} className="block text-xs font-semibold text-slate-700 mb-1">
                    Employment Type <span className="text-rose-500">*</span>
                  </label>
                  <select
                    id={`car_emp_${car.id}`}
                    value={car.employmentType}
                    onChange={(e) => updateCareerItem(car.id, { employmentType: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    {EMPLOYMENT_TYPES.map((et) => (
                      <option key={et.value} value={et.value}>
                        {et.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor={`car_sec_${car.id}`} className="block text-xs font-semibold text-slate-700 mb-1">
                    Industry / Sector <span className="text-rose-500">*</span>
                  </label>
                  <select
                    id={`car_sec_${car.id}`}
                    value={car.occupation}
                    onChange={(e) => updateCareerItem(car.id, { occupation: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    {OCCUPATION_SECTORS.map((sec) => (
                      <option key={sec} value={sec}>
                        {sec}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor={`car_des_${car.id}`} className="block text-xs font-semibold text-slate-700 mb-1">
                    Job Designation <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    id={`car_des_${car.id}`}
                    placeholder="e.g. Senior Software Engineer / Manager"
                    value={car.designation}
                    onChange={(e) => updateCareerItem(car.id, { designation: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  />
                </div>

                <div>
                  <label htmlFor={`car_loc_${car.id}`} className="block text-xs font-semibold text-slate-700 mb-1">
                    Work Location <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    id={`car_loc_${car.id}`}
                    placeholder="e.g. Kolkata / Bengaluru / Remote"
                    value={car.workLocation}
                    onChange={(e) => updateCareerItem(car.id, { workLocation: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  />
                </div>

                {/* Company Name & Privacy toggle */}
                <div className="sm:col-span-2 p-3 bg-white rounded-lg border border-slate-200">
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor={`car_comp_${car.id}`} className="text-xs font-semibold text-slate-700">
                      Company / Organization Name
                    </label>
                    <FieldVisibilitySelect
                      value={draft.companyVisibility}
                      onChange={(val) => updateField('companyVisibility', val)}
                      label="Company Privacy"
                    />
                  </div>
                  <input
                    type="text"
                    id={`car_comp_${car.id}`}
                    placeholder="e.g. Tata Consultancy Services, Cognizant, etc."
                    value={car.companyName}
                    onChange={(e) => updateCareerItem(car.id, { companyName: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-md border border-slate-300 text-sm"
                  />
                  <label className="flex items-center gap-2 mt-2 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={car.showIndustryOnly}
                      onChange={(e) => updateCareerItem(car.id, { showIndustryOnly: e.target.checked })}
                      className="rounded text-rose-600"
                    />
                    <span>Show only industry sector instead of exact company name on public profile</span>
                  </label>
                </div>

                {/* Annual Income (Strictly as a Range) */}
                <div className="sm:col-span-2 p-3 bg-white rounded-lg border border-slate-200">
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor={`car_inc_${car.id}`} className="text-xs font-bold text-slate-800">
                      Annual Income (Self-Declared Range) <span className="text-rose-500">*</span>
                    </label>
                    <FieldVisibilitySelect
                      value={draft.incomeVisibility}
                      onChange={(val) => updateField('incomeVisibility', val)}
                      label="Income Privacy"
                    />
                  </div>
                  <select
                    id={`car_inc_${car.id}`}
                    value={car.annualIncome}
                    onChange={(e) => updateCareerItem(car.id, { annualIncome: e.target.value })}
                    className="w-full px-3 py-2 rounded-md border border-slate-300 text-sm bg-white font-medium"
                  >
                    {ANNUAL_INCOME_RANGES.map((inc) => (
                      <option key={inc} value={inc}>
                        {inc}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-1.5 mt-2 text-[11px] text-amber-700 bg-amber-50 px-2.5 py-1.5 rounded-md border border-amber-200">
                    <Info className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Notice: Income is strictly self-declared by applicants and is never labeled as verified.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Free text career description */}
        <div className="mt-5">
          <label htmlFor="careerDescription" className="block text-xs font-semibold text-slate-700 mb-1">
            Career Overview &amp; Goals (Optional, max 500 chars)
          </label>
          <textarea
            id="careerDescription"
            rows={3}
            maxLength={500}
            placeholder="Describe your current work responsibilities, professional goals, and career journey..."
            value={draft.careerDescription || ''}
            onChange={(e) => updateField('careerDescription', e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-rose-500 bg-white"
          />
          <ContentModerationWarning issues={careerNotesIssues} />
        </div>
      </div>
    </div>
  );
};
