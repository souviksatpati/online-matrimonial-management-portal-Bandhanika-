import React, { useState } from 'react';
import { ShieldCheck, Smartphone } from 'lucide-react';
import { ProfileDraft } from '../types.js';
import { useAuth } from '../../../context/AuthContext.js';

interface Props {
  draft: ProfileDraft;
  updateField?: <K extends keyof ProfileDraft>(field: K, value: ProfileDraft[K]) => void;
  errors?: Record<string, string>;
}

const MOBILE_REGEX = /^\+\d{1,4}\d{6,14}$/;

export const LockedRegistrationFields: React.FC<Props> = ({ draft, updateField, errors }) => {
  const { user } = useAuth();
  const [mobileError, setMobileError] = useState<string | null>(null);

  const mobileValue = draft.mobile ?? user?.mobile ?? '';

  const handleMobileChange = (val: string) => {
    const cleaned = val.replace(/[^\d+]/g, '');
    updateField?.('mobile', cleaned);
    if (cleaned && !MOBILE_REGEX.test(cleaned)) {
      setMobileError('Enter mobile with country code, e.g. +919876543210');
    } else {
      setMobileError(null);
    }
  };

  return (
    <div className="p-4 sm:p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/80 pb-2.5">
        <div>
          <h4 className="text-sm font-bold text-slate-900">Identity &amp; Contact Details</h4>
          <p className="text-xs text-slate-600">
            Email is verified via Google. Your mobile number is stored privately and never shown without approval.
          </p>
        </div>
        <span className="text-xs font-mono font-semibold text-slate-800 flex items-center gap-1 shrink-0">
          {draft.matrimonyId || user?.matrimonyId || '—'}
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 inline" />
        </span>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">
          Full Name *
        </label>
        <input
          type="text"
          value={draft.fullName ?? user?.fullName ?? ''}
          onChange={(e) => updateField?.('fullName', e.target.value)}
          placeholder="Enter your full name"
          className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
        />
        {errors?.fullName && <p className="text-[11px] text-rose-600 mt-1">{errors.fullName}</p>}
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
          {errors?.gender && <p className="text-[11px] text-rose-600 mt-1">{errors.gender}</p>}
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
          {errors?.dateOfBirth && (
            <p className="text-[11px] text-rose-600 mt-1">{errors.dateOfBirth}</p>
          )}
        </div>
      </div>

      {/* Email & Mobile (No OTP step) */}
      <div className="pt-2 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Google Email</label>
          <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-800">
            <span className="truncate">{draft.email || user?.email || '—'}</span>
            <span className="ml-2 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold shrink-0">
              Email verified
            </span>
          </div>
        </div>

        <div>
          <label className="block font-semibold text-slate-700 mb-1 flex items-center justify-between">
            <span className="flex items-center gap-1">
              <Smartphone className="w-3.5 h-3.5 text-slate-500" /> Mobile Number *
            </span>
            <span className="text-[10px] font-semibold text-slate-500 bg-slate-200/70 px-1.5 py-0.5 rounded">
              not verified
            </span>
          </label>
          <input
            type="tel"
            value={mobileValue}
            onChange={(e) => handleMobileChange(e.target.value)}
            placeholder="+919876543210"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
          />
          {(mobileError || errors?.mobile) && (
            <p className="text-[11px] text-rose-600 mt-1">{mobileError || errors?.mobile}</p>
          )}
        </div>
      </div>
    </div>
  );
};
