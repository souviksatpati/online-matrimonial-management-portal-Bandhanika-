import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useProfileDraft } from '../hooks/useProfileDraft.js';
import { WizardProgress } from './WizardProgress.js';
import { Step1Personal } from '../steps/Step1Personal.js';
import { Step2EducationCareer } from '../steps/Step2EducationCareer.js';
import { Step3Family } from '../steps/Step3Family.js';
import { Step4Address } from '../steps/Step4Address.js';
import { Step5Preferences } from '../steps/Step5Preferences.js';
import { Step6Photos } from '../steps/Step6Photos.js';
import { Step7Review } from '../steps/Step7Review.js';
import { ArrowLeft, ArrowRight, Save, CheckCircle2, Clock, Minus, Heart, AlertCircle, Sparkles } from 'lucide-react';

interface Props {
  onCancel?: () => void;
  onMinimise?: () => void;
  initialStep?: number;
}

export const ProfileWizard: React.FC<Props> = ({ initialStep, onMinimise }) => {
  const {
    draft,
    loading,
    saving,
    lastSaved,
    saveError,
    errors,
    completedSteps,
    updateField,
    goToStep,
    nextStep,
    prevStep,
    saveNow,
    publishProfile,
    addPhoto,
    uploadPhotoFile,
    updatePhotoMeta,
    reorderPhotosList,
    removePhoto,
    setMainPhoto,
  } = useProfileDraft();

  const [justPublished, setJustPublished] = useState(false);

  React.useEffect(() => {
    if (initialStep && initialStep >= 1 && initialStep <= 7 && draft.currentStep !== initialStep) {
      goToStep(initialStep);
    }
  }, [initialStep, goToStep, draft.currentStep]);

  const missingRequired: Array<{ label: string; step: number }> = [];
  if (!draft.gender) missingRequired.push({ label: 'Gender', step: 1 });
  if (!draft.dateOfBirth) missingRequired.push({ label: 'Date of Birth (18+)', step: 1 });
  if (!draft.maritalStatus) missingRequired.push({ label: 'Marital Status', step: 1 });
  if (!draft.heightCm) missingRequired.push({ label: 'Height', step: 1 });
  if (!draft.religion) missingRequired.push({ label: 'Religion', step: 1 });
  if (!draft.motherTongue) missingRequired.push({ label: 'Mother Tongue', step: 1 });
  if (!draft.educationList?.length || !draft.educationList[0]?.highestEducation) missingRequired.push({ label: 'Education', step: 2 });
  if (!draft.careerList?.length || !draft.careerList[0]?.occupation) missingRequired.push({ label: 'Occupation', step: 2 });
  if (!draft.state || !draft.city) missingRequired.push({ label: 'State & City', step: 4 });
  if (!draft.photos?.length) missingRequired.push({ label: 'At least 1 photo', step: 6 });
  if (!draft.accuracyConfirmed) missingRequired.push({ label: 'Declaration checkbox', step: 7 });

  const handleSaveAndPublish = async () => {
    if (missingRequired.length > 0) return;
    const ok = await publishProfile();
    if (ok) {
      setJustPublished(true);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col h-full">
        {onMinimise && (
          <div className="p-3.5 pt-safe flex justify-end border-b border-amber-100/80">
            <button
              type="button"
              id="card-minimise-btn"
              onClick={onMinimise}
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
              aria-label="Minimise profile details card"
            >
              <Minus className="w-4 h-4" />
              <span>Minimise</span>
            </button>
          </div>
        )}
        <div className="py-12 text-center text-slate-500 text-sm">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-rose-600 mb-3" />
          <p>Loading your profile details...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full overflow-hidden text-left">
      {/* ─── Sticky Header ───────────────────────────────────────────── */}
      <div className="shrink-0 p-3.5 sm:p-5 pt-safe border-b border-amber-100/80 bg-[#FFFDF9]/95">
        <div className="flex items-center justify-between mb-2.5 sm:mb-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center shrink-0 shadow-xs">
              <Heart className="w-4 h-4 fill-rose-100 text-rose-600" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight truncate">
                Complete your profile
              </h2>
              {draft.profileStatus === 'ACTIVE' && draft.lastSavedAt && (
                <p className="text-[11px] text-emerald-700 font-semibold">
                  Last updated: {new Date(draft.lastSavedAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                </p>
              )}
            </div>
          </div>
          {onMinimise && (
            <button
              type="button"
              id="card-minimise-btn"
              onClick={onMinimise}
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 active:bg-slate-200 rounded-lg transition shrink-0"
              aria-label="Minimise profile details card"
            >
              <Minus className="w-4 h-4" />
              <span className="hidden sm:inline">Minimise</span>
            </button>
          )}
        </div>

        {/* Top Progress Tracker */}
        <WizardProgress
          currentStep={draft.currentStep}
          onSelectStep={goToStep}
          completenessPercent={draft.completenessPercent}
          completedSteps={completedSteps}
        />
      </div>

      {/* ─── Scrollable Active Step Form ─────────────────────────────── */}
      <div
        className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 focus:outline-none min-w-0"
        onFocusCapture={(e) => {
          const target = e.target as HTMLElement | null;
          if (target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName)) {
            setTimeout(() => target.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }), 150);
          }
        }}
      >
        {draft.currentStep === 1 && (
          <Step1Personal draft={draft} updateField={updateField} errors={errors} />
        )}
        {draft.currentStep === 2 && (
          <Step2EducationCareer draft={draft} updateField={updateField} errors={errors} />
        )}
        {draft.currentStep === 3 && (
          <Step3Family draft={draft} updateField={updateField} errors={errors} />
        )}
        {draft.currentStep === 4 && (
          <Step4Address draft={draft} updateField={updateField} errors={errors} />
        )}
        {draft.currentStep === 5 && (
          <Step5Preferences draft={draft} updateField={updateField} errors={errors} />
        )}
        {draft.currentStep === 6 && (
          <Step6Photos
            draft={draft}
            updateField={updateField}
            addPhoto={addPhoto}
            uploadPhotoFile={uploadPhotoFile}
            updatePhotoMeta={updatePhotoMeta}
            reorderPhotosList={reorderPhotosList}
            removePhoto={removePhoto}
            setMainPhoto={setMainPhoto}
            errors={errors}
          />
        )}
        {justPublished && (
          <div className="mb-4 p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950 space-y-3">
            <div className="flex items-center gap-2 font-extrabold text-base text-emerald-800">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>Your profile is live!</span>
            </div>
            <p className="text-xs text-emerald-800">
              Your details are saved and published. Other members can now discover your profile in Matches and Search.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Link
                to={`/profiles/${draft.matrimonyId}`}
                className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold"
              >
                View my public profile
              </Link>
              <Link
                to="/matches"
                className="px-4 py-2 rounded-xl bg-white border border-emerald-300 hover:bg-emerald-100 text-emerald-800 text-xs font-bold"
              >
                Go to Matches
              </Link>
            </div>
          </div>
        )}

        {draft.currentStep === 7 && (
          <>
            {missingRequired.length > 0 && (
              <div className="mb-4 p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
                <p className="font-bold">Complete these required items before publishing:</p>
                <div className="flex flex-wrap gap-2">
                  {missingRequired.map((m) => (
                    <button
                      key={m.label}
                      type="button"
                      onClick={() => goToStep(m.step)}
                      className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 hover:bg-amber-100 font-semibold text-amber-900"
                    >
                      {m.label} (Go to step {m.step})
                    </button>
                  ))}
                </div>
              </div>
            )}
            <Step7Review
              draft={draft}
              updateField={updateField}
              goToStep={goToStep}
              saveNow={saveNow}
              publishProfile={publishProfile}
              errors={errors}
            />
          </>
        )}
      </div>

      {/* ─── Sticky Footer Controls ──────────────────────────────────── */}
      <div className="shrink-0 border-t border-amber-100/80 bg-[#FFFDF9]/95 p-3 sm:p-4 pb-safe flex flex-col sm:flex-row items-center justify-between gap-2.5 sm:gap-3">
        {/* Autosave Status Indicator */}
        <div className="flex items-center gap-2 text-xs text-slate-500 order-2 sm:order-1 min-w-0">
          {saving ? (
            <span className="flex items-center gap-1.5 text-amber-600 font-medium">
              <Clock className="w-3.5 h-3.5 animate-spin shrink-0" /> Saving...
            </span>
          ) : saveError ? (
            <span className="flex items-center gap-1.5 text-rose-600 font-semibold truncate">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {saveError}
            </span>
          ) : lastSaved ? (
            <span className="flex items-center gap-1.5 text-emerald-600 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> Saved ({lastSaved.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})
            </span>
          ) : null}
        </div>

        {/* Navigation Buttons */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end order-1 sm:order-2">
          {draft.currentStep > 1 && (
            <button
              type="button"
              onClick={prevStep}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition flex items-center justify-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
          )}

          {draft.currentStep < 7 ? (
            <>
              <button
                type="button"
                onClick={saveNow}
                disabled={saving}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs sm:text-sm font-semibold text-slate-700 transition flex items-center justify-center gap-1.5"
              >
                <Save className="w-4 h-4" />
                <span>Save draft</span>
              </button>
              <button
                type="button"
                onClick={nextStep}
                disabled={saving}
                className="min-h-[44px] flex-1 sm:flex-none px-5 py-2 rounded-xl bg-[#C81E3D] hover:bg-[#b01633] text-xs sm:text-sm font-bold text-white shadow-md shadow-rose-900/20 transition flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <span>Next</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={saveNow}
                disabled={saving}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs sm:text-sm font-semibold text-slate-700 transition flex items-center justify-center gap-1.5"
              >
                <Save className="w-4 h-4" />
                <span>Save as Draft</span>
              </button>
              <button
                type="button"
                onClick={handleSaveAndPublish}
                disabled={saving || missingRequired.length > 0}
                className="min-h-[44px] flex-1 sm:flex-none px-5 py-2 rounded-xl bg-[#C81E3D] hover:bg-[#b01633] text-xs sm:text-sm font-bold text-white shadow-md shadow-rose-900/20 transition flex items-center justify-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <Sparkles className="w-4 h-4" />
                <span>Save &amp; Publish</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
