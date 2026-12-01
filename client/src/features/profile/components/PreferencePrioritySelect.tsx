import React from 'react';
import { PreferencePriority } from '../types.js';

interface Props {
  value: PreferencePriority;
  onChange: (val: PreferencePriority) => void;
  label?: string;
}

export const PreferencePrioritySelect: React.FC<Props> = ({ value, onChange, label }) => {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-1">
      {label && <span className="text-xs font-medium text-slate-600">{label}</span>}
      <div
        className="inline-flex rounded-lg p-0.5 bg-slate-100 border border-slate-200 text-xs font-semibold"
        role="group"
        aria-label="Preference priority"
      >
        <button
          type="button"
          onClick={() => onChange('no_preference')}
          className={`px-3 py-1 rounded-md transition ${
            value === 'no_preference'
              ? 'bg-white text-slate-800 shadow-xs font-bold'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          No preference
        </button>
        <button
          type="button"
          onClick={() => onChange('preferred')}
          className={`px-3 py-1 rounded-md transition ${
            value === 'preferred'
              ? 'bg-amber-100 text-amber-900 shadow-xs font-bold'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          Preferred
        </button>
        <button
          type="button"
          onClick={() => onChange('must_have')}
          className={`px-3 py-1 rounded-md transition ${
            value === 'must_have'
              ? 'bg-rose-600 text-white shadow-xs font-bold'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          Must have
        </button>
      </div>
    </div>
  );
};
