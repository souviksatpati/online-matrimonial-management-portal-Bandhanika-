import React from 'react';
import { FieldVisibility } from '../types.js';
import { Globe, Users, Lock } from 'lucide-react';

interface Props {
  value: FieldVisibility;
  onChange: (val: FieldVisibility) => void;
  label?: string;
}

export const FieldVisibilitySelect: React.FC<Props> = ({ value, onChange, label }) => {
  return (
    <div className="inline-flex items-center gap-1.5 text-xs text-slate-500">
      {label && <span className="text-[11px] text-slate-400">{label}:</span>}
      <div className="relative inline-flex items-center">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value as FieldVisibility)}
          className="appearance-none bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-md pl-6 pr-6 py-1 text-xs font-medium cursor-pointer focus:outline-none focus:ring-1 focus:ring-rose-500 transition"
          aria-label="Field visibility privacy selector"
        >
          <option value="everyone">Everyone</option>
          <option value="connections">Connections only</option>
          <option value="only_me">Only me</option>
        </select>
        <span className="absolute left-1.5 pointer-events-none text-slate-400">
          {value === 'everyone' && <Globe className="w-3.5 h-3.5 text-emerald-600" />}
          {value === 'connections' && <Users className="w-3.5 h-3.5 text-blue-600" />}
          {value === 'only_me' && <Lock className="w-3.5 h-3.5 text-amber-600" />}
        </span>
        <span className="absolute right-1.5 pointer-events-none text-slate-400 text-[9px]">▼</span>
      </div>
    </div>
  );
};
