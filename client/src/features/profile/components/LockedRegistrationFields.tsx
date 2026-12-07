import React from 'react';
import { ShieldCheck, Smartphone } from 'lucide-react';
import { ProfileDraft } from '../types.js';
import { useAuth } from '../../../context/AuthContext.js';

interface Props {
  draft: ProfileDraft;
  updateField?: <K extends keyof ProfileDraft>(field: K, value: ProfileDraft[K]) => void;
}

export const LockedRegistrationFields: React.FC<Props> = ({ draft, updateField }) => {
  const { user } = useAuth();
  const mobileVal = draft.mobile ?? user?.mobile ?? '';
  const mobileValid = !mobileVal || /^\+[1-9]\d{7,14}$/.test(mobileVal.trim());

  return (
    <div className="p-4 sm:p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/80 pb-2.5">
        <div>
          <h4 className="text-sm font-bold text-slate-900">Identity &amp; Contact Details</h4>
          <p className="text-xs text-slate-600">
            Email is verified via Google (Email verified). Your mobile number is private by default.
          </p>
        </div>
        <span className="text-xs font-mono font-semibold text-slate-800 flex items-center gap-1 shrink-0">
          {draft.matrimonyId || user?.matrimonyId || '—'}
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 inline" />
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Profile Created For *
          </label>
          <select
            value={draft.profileFor || 'self'}
            onChange={(e) => updateField?.('profileFor', e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
          >
            <option value="self">Myself</option>
            <option value="parent">Son / Daughter (Parent)</option>
            <option value="sibling">Brother / Sister</option>
            <option value="relative">Relative / Friend</option>
            <option value="guardian">Legal Guardian</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Gender *</label>
          <select
            value={draft.gender || ''}
            onChange={(e) => updateField?.('gender', e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
          >
            <option value="">Select gender</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Date of Birth (18+) *
          </label>
          <input
            type="date"
            value={draft.dateOfBirth || ''}
            onChange={(e) => updateField?.('dateOfBirth', e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
          />
        </div>
      </div>

      <div className="pt-2 border-t border-slate-200/70 space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
            <Smartphone className="w-3.5 h-3.5 text-slate-600" />
            <span>Mobile Number (with country code, private by default) *</span>
          </label>
          <span className="text-[11px] font-medium text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
            not verified
          </span>
        </div>

        <input
          type="tel"
          value={mobileVal}
          onChange={(e) => updateField?.('mobile', e.target.value)}
          placeholder="+919876543210"
          className={`w-full px-3 py-2 rounded-lg border bg-white text-slate-900 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-rose-500 ${
            mobileValid ? 'border-slate-300' : 'border-rose-400'
          }`}
        />
        {!mobileValid && (
          <p className="text-xs text-rose-700 font-medium">
            Please include a valid country code (e.g. +919876543210).
          </p>
        )}
      </div>
    </div>
  );
};
