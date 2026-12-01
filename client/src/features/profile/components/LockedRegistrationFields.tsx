import React from 'react';
import { Link } from 'react-router-dom';
import { Lock, ShieldCheck } from 'lucide-react';
import { ProfileDraft } from '../types.js';

interface Props {
  draft: ProfileDraft;
}

export const LockedRegistrationFields: React.FC<Props> = ({ draft }) => {
  return (
    <div className="p-4 sm:p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/80 pb-2.5">
        <div className="flex items-center gap-2">
          <div className="p-1 rounded-md bg-slate-200/70 text-slate-700">
            <Lock className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-800">Verified Registration Facts</h4>
            <p className="text-xs text-slate-500">Locked to prevent profile impersonation.</p>
          </div>
        </div>
        <Link
          to="/account"
          className="text-xs font-semibold text-rose-600 hover:text-rose-700 hover:underline inline-flex items-center gap-1"
        >
          <span>Edit in account settings</span> &rarr;
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
        <div>
          <span className="text-slate-400 block text-[11px]">Profile Created For</span>
          <span className="font-semibold text-slate-800 capitalize">{draft.profileFor || 'Self'}</span>
        </div>
        <div>
          <span className="text-slate-400 block text-[11px]">Full Legal Name</span>
          <span className="font-semibold text-slate-800">{draft.fullName || '—'}</span>
        </div>
        <div>
          <span className="text-slate-400 block text-[11px]">Matrimony ID</span>
          <span className="font-mono font-semibold text-slate-800 flex items-center gap-1">
            {draft.matrimonyId || 'MTRHDEV001'}
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 inline" />
          </span>
        </div>
        <div>
          <span className="text-slate-400 block text-[11px]">Gender</span>
          <span className="font-semibold text-slate-800 capitalize">{draft.gender || '—'}</span>
        </div>
        <div>
          <span className="text-slate-400 block text-[11px]">Date of Birth (18+)</span>
          <span className="font-semibold text-slate-800">{draft.dateOfBirth || '—'}</span>
        </div>
        <div>
          <span className="text-slate-400 block text-[11px]">Verified Mobile</span>
          <span className="font-mono font-semibold text-slate-800">{draft.mobile || '—'}</span>
        </div>
      </div>
    </div>
  );
};
