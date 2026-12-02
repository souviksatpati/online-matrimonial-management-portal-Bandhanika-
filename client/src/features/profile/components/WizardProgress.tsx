import React from 'react';
import { Check } from 'lucide-react';

export interface StepMeta {
  number: number;
  id: string;
  title: string;
  shortTitle: string;
}

export const WIZARD_STEPS: StepMeta[] = [
  { number: 1, id: 'personal', title: 'Personal Information', shortTitle: 'Personal' },
  { number: 2, id: 'education_career', title: 'Education & Career', shortTitle: 'Career' },
  { number: 3, id: 'family', title: 'Family Information', shortTitle: 'Family' },
  { number: 4, id: 'address', title: 'Address & Location', shortTitle: 'Address' },
  { number: 5, id: 'preferences', title: 'Partner Preferences', shortTitle: 'Preferences' },
  { number: 6, id: 'photos', title: 'Photos & Privacy', shortTitle: 'Photos' },
  { number: 7, id: 'review', title: 'Review & Publish', shortTitle: 'Review' },
];

interface Props {
  currentStep: number;
  onSelectStep: (step: number) => void;
  completenessPercent: number;
  completedSteps: number[];
}

export const WizardProgress: React.FC<Props> = ({
  currentStep,
  onSelectStep,
  completenessPercent,
  completedSteps,
}) => {
  return (
    <div className="space-y-4">
      {/* Top Bar: Completeness meter & Live status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-rose-50/80 p-3 sm:p-4 rounded-xl border border-rose-100">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-rose-700">
              Profile Completeness
            </span>
            <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-white text-rose-800 border border-rose-200">
              {completenessPercent}%
            </span>
          </div>
          <p className="text-xs text-slate-600 mt-0.5">
            Profiles with 80%+ completeness receive 5x higher serious matrimonial interest.
          </p>
        </div>

        {/* Progress Bar */}
        <div className="w-full sm:w-48 bg-slate-200 rounded-full h-2.5 overflow-hidden">
          <div
            className="bg-gradient-to-r from-rose-600 to-amber-500 h-2.5 rounded-full transition-all duration-300"
            style={{ width: `${completenessPercent}%` }}
            role="progressbar"
            aria-valuenow={completenessPercent}
            aria-valuemin={0}
            aria-valuemax={100}
          />
        </div>
      </div>

      {/* Mobile Compact Step Bar */}
      <div className="sm:hidden space-y-1.5">
        <div className="flex items-center justify-between text-xs font-bold text-slate-800">
          <span>
            Step {currentStep} of {WIZARD_STEPS.length} ·{' '}
            <span className="text-[#C81E3D]">
              {WIZARD_STEPS.find((s) => s.number === currentStep)?.title}
            </span>
          </span>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {WIZARD_STEPS.map((step) => {
            const isCurrent = step.number === currentStep;
            const isCompleted = completedSteps.includes(step.number) || step.number < currentStep;
            return (
              <button
                key={step.number}
                type="button"
                onClick={() => onSelectStep(step.number)}
                aria-label={`Step ${step.number}: ${step.title}`}
                className="py-2 flex items-center"
              >
                <span
                  className={`h-2 w-full rounded-full transition-colors ${
                    isCurrent ? 'bg-[#C81E3D]' : isCompleted ? 'bg-emerald-600' : 'bg-slate-200'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Step Numbers & Titles: Tablet & Desktop Step Tracker */}
      <nav aria-label="Profile Wizard Steps" className="hidden sm:block overflow-x-auto pb-1">
        <ol className="flex items-center min-w-max sm:min-w-0 justify-between gap-1 sm:gap-2">
          {WIZARD_STEPS.map((step) => {
            const isCurrent = step.number === currentStep;
            const isCompleted = completedSteps.includes(step.number);
            const isPassed = step.number < currentStep;

            return (
              <li key={step.number} className="flex-1 text-center">
                <button
                  type="button"
                  onClick={() => onSelectStep(step.number)}
                  className={`w-full group py-2 px-1 sm:px-2 rounded-lg flex flex-col items-center gap-1 transition focus:outline-none focus:ring-2 focus:ring-rose-500 ${
                    isCurrent
                      ? 'bg-rose-50 border-b-2 border-rose-600 font-bold'
                      : 'hover:bg-slate-50'
                  }`}
                  aria-current={isCurrent ? 'step' : undefined}
                >
                  <div
                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs font-bold transition ${
                      isCurrent
                        ? 'bg-rose-600 text-white shadow-sm ring-2 ring-rose-200'
                        : isCompleted || isPassed
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 text-slate-600 group-hover:bg-slate-300'
                    }`}
                  >
                    {isCompleted && !isCurrent ? (
                      <Check className="w-4 h-4 stroke-[3]" />
                    ) : (
                      step.number
                    )}
                  </div>
                  <span
                    className={`text-[11px] sm:text-xs leading-tight transition ${
                      isCurrent
                        ? 'text-rose-700 font-bold'
                        : isCompleted
                        ? 'text-slate-700 font-medium'
                        : 'text-slate-400 font-normal'
                    }`}
                  >
                    <span className="sm:hidden">{step.shortTitle}</span>
                    <span className="hidden sm:inline">{step.title}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>
    </div>
  );
};
