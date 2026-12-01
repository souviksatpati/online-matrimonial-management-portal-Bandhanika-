import React, { useCallback, useEffect, useState } from 'react';
import { Alert } from '../../components/ui/Alert.js';
import {
  ActingGrant,
  ActingProfile,
  DelegateGrant,
  DelegateScope,
  DelegateSettings,
  delegateService,
} from '../../services/delegateService.js';

const SCOPES: Array<{ value: DelegateScope; label: string; detail: string }> = [
  { value: 'view_only', label: 'View profile', detail: 'Read profile details only.' },
  { value: 'edit_profile', label: 'Edit profile', detail: 'Update the profile text and details.' },
  { value: 'respond_to_interests', label: 'Respond to interests', detail: 'Respond to incoming interest requests.' },
];

function getErrorMessage(error: unknown): string {
  const response = (error as { response?: { data?: { error?: { message?: string } } } })?.response;
  return response?.data?.error?.message || 'Something went wrong. Please try again.';
}

export const FamilyAccessPage: React.FC = () => {
  const [delegates, setDelegates] = useState<DelegateGrant[]>([]);
  const [actingGrants, setActingGrants] = useState<ActingGrant[]>([]);
  const [settings, setSettings] = useState<DelegateSettings | null>(null);
  const [selectedOwner, setSelectedOwner] = useState('');
  const [actingProfile, setActingProfile] = useState<ActingProfile | null>(null);
  const [interests, setInterests] = useState<Array<{
    id: string;
    note: string | null;
    createdAt: string;
    sender: { matrimonyId: string; fullName: string };
  }>>([]);
  const [relationship, setRelationship] = useState('');
  const [contactType, setContactType] = useState<'email' | 'mobile'>('email');
  const [contact, setContact] = useState('');
  const [inviteScopes, setInviteScopes] = useState<DelegateScope[]>(['view_only']);
  const [scopeEdits, setScopeEdits] = useState<Record<string, DelegateScope[]>>({});
  const [otpByInvite, setOtpByInvite] = useState<Record<string, string>>({});
  const [profileOtp, setProfileOtp] = useState('');
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [profileDevOtp, setProfileDevOtp] = useState<string | null>(null);
  const [profileEdit, setProfileEdit] = useState({
    aboutYourself: '',
    maritalStatus: '',
    heightCm: '',
    religion: '',
    motherTongue: '',
    city: '',
    state: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const refresh = async () => {
    const [delegateRows, actingRows, ownerSettings] = await Promise.all([
      delegateService.list(),
      delegateService.getActingGrants(),
      delegateService.getOwnerSettings(),
    ]);
    setDelegates(delegateRows);
    setActingGrants(actingRows);
    setSettings(ownerSettings);
    setScopeEdits((current) => {
      const next = { ...current };
      for (const grant of delegateRows) {
        if (!(grant.id in next)) next[grant.id] = grant.scopes;
      }
      return next;
    });
  };

  const loadActingContext = useCallback(async (ownerUserId: string) => {
    setActingProfile(null);
    setInterests([]);
    const grant = actingGrants.find((item) => item.ownerUserId === ownerUserId);
    if (!grant) return;
    try {
      if (grant.scopes.includes('view_only') || grant.scopes.includes('edit_profile')) {
        const profile = await delegateService.getActingProfile(ownerUserId);
        setActingProfile(profile);
        setProfileEdit({
          aboutYourself: profile.aboutYourself || '',
          maritalStatus: profile.maritalStatus || '',
          heightCm: profile.heightCm == null ? '' : String(profile.heightCm),
          religion: profile.religion || '',
          motherTongue: profile.motherTongue || '',
          city: profile.city || '',
          state: profile.state || '',
        });
      }
      if (grant.scopes.includes('respond_to_interests')) {
        setInterests(await delegateService.getActingInterests(ownerUserId));
      }
    } catch (error) {
      setNotice({ type: 'error', text: getErrorMessage(error) });
    }
  }, [actingGrants]);

  useEffect(() => {
    void refresh()
      .catch((error: unknown) => setNotice({ type: 'error', text: getErrorMessage(error) }))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedOwner) return;
    if (actingGrants.some((grant) => grant.ownerUserId === selectedOwner)) {
      void loadActingContext(selectedOwner);
    } else {
      setSelectedOwner('');
      setActingProfile(null);
      setInterests([]);
    }
  }, [actingGrants, loadActingContext, selectedOwner]);

  const runAction = async (action: () => Promise<void>, successText: string) => {
    setSaving(true);
    setNotice(null);
    try {
      await action();
      await refresh();
      setNotice({ type: 'success', text: successText });
    } catch (error) {
      setNotice({ type: 'error', text: getErrorMessage(error) });
    } finally {
      setSaving(false);
    }
  };

  const toggleScope = (
    current: DelegateScope[],
    value: DelegateScope,
    update: (scopes: DelegateScope[]) => void
  ) => {
    const next = current.includes(value)
      ? current.filter((scope) => scope !== value)
      : [...current, value];
    if (next.length) update(next);
  };

  const invite = () => {
    if (!relationship.trim() || !contact.trim()) {
      setNotice({ type: 'error', text: 'Enter the family member account contact and relationship.' });
      return;
    }
    void runAction(async () => {
      const result = await delegateService.invite({
        [contactType]: contact.trim(),
        relationship: relationship.trim(),
        scopes: inviteScopes,
      });
      setDevOtp(result.devOtp || null);
      setOtpByInvite((previous) => ({ ...previous, [result.id]: '' }));
      setContact('');
      setRelationship('');
    }, 'Family invitation created. The consent code was sent to your verified mobile.');
  };

  const resendCode = (id: string) => {
    void runAction(async () => {
      const result = await delegateService.resendConsentCode(id);
      setDevOtp(result.devOtp || null);
    }, 'A new consent code was sent to your verified mobile.');
  };

  const consent = (id: string) => {
    const otp = otpByInvite[id] || '';
    if (!/^\d{6}$/.test(otp)) {
      setNotice({ type: 'error', text: 'Enter the six-digit code sent to your verified mobile.' });
      return;
    }
    void runAction(async () => {
      await delegateService.consent(id, otp);
      setOtpByInvite((previous) => ({ ...previous, [id]: '' }));
    }, 'Family access is now active.');
  };

  const saveScopes = (grant: DelegateGrant) => {
    const scopes = scopeEdits[grant.id] || grant.scopes;
    void runAction(async () => {
      await delegateService.updateScopes(grant.id, scopes);
    }, 'Delegate permissions updated.');
  };

  const revoke = (grant: DelegateGrant) => {
    if (!window.confirm(`Revoke family access for ${grant.delegateName}? This takes effect immediately.`)) return;
    void runAction(async () => {
      await delegateService.revoke(grant.id);
    }, 'Family access revoked immediately.');
  };

  const setLabel = (enabled: boolean) => {
    void runAction(async () => {
      await delegateService.setFamilyAssistedLabel(enabled);
    }, `Family-assisted label ${enabled ? 'enabled' : 'removed'}.`);
  };

  const startOwnerConsent = () => {
    void runAction(async () => {
      const result = await delegateService.startProfileConsent();
      setProfileDevOtp(result.devOtp || null);
    }, 'An owner consent code was sent to your verified mobile.');
  };

  const confirmOwnerConsent = () => {
    void runAction(async () => {
      await delegateService.confirmProfileConsent(profileOtp);
      setProfileOtp('');
      setProfileDevOtp(null);
    }, 'Your profile consent is confirmed. Your profile can now be reviewed for publication.');
  };

  const saveActingProfile = () => {
    if (!selectedOwner) return;
    const heightCm = profileEdit.heightCm.trim() ? Number(profileEdit.heightCm) : null;
    if (heightCm !== null && (!Number.isFinite(heightCm) || heightCm < 90 || heightCm > 250)) {
      setNotice({ type: 'error', text: 'Enter a height between 90 and 250 cm, or leave it blank.' });
      return;
    }
    void runAction(async () => {
      await delegateService.editActingProfile(selectedOwner, { ...profileEdit, heightCm });
      await loadActingContext(selectedOwner);
    }, 'Profile changes saved.');
  };

  const respond = (interestId: string, decision: 'accept' | 'decline') => {
    if (!selectedOwner) return;
    void runAction(async () => {
      await delegateService.respondToInterest(selectedOwner, interestId, decision);
      setInterests((current) => current.filter((item) => item.id !== interestId));
    }, 'Your response was recorded as a family delegate.');
  };

  if (loading) {
    return <div className="mx-auto max-w-5xl px-4 py-12 text-center text-sm text-slate-500">Loading family access…</div>;
  }

  const pendingDelegates = delegates.filter((grant) => grant.status === 'PENDING_OWNER_CONSENT');
  const activeDelegates = delegates.filter((grant) => grant.status === 'ACTIVE');
  const actingGrant = actingGrants.find((grant) => grant.ownerUserId === selectedOwner);

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <header>
        <h1 className="text-2xl font-extrabold text-slate-900">Family access</h1>
        <p className="mt-1 text-sm text-slate-600">
          The profile owner chooses exactly what a family delegate can do and can revoke access at any time.
        </p>
      </header>
      {notice && <Alert type={notice.type} message={notice.text} />}

      {settings?.ownerConsentStatus === 'pending_owner_consent' && (
        <section className="space-y-3 rounded-2xl border border-amber-300 bg-amber-50 p-5">
          <h2 className="text-base font-bold text-amber-950">Confirm ownership of your profile</h2>
          <p className="text-sm text-amber-900">
            This profile stays unpublished until you verify your own mobile number and confirm that it belongs to you.
          </p>
          {!profileDevOtp && !profileOtp ? (
            <button type="button" disabled={saving} onClick={startOwnerConsent} className="rounded-lg bg-amber-800 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
              Send consent code
            </button>
          ) : (
            <div className="space-y-2">
              {profileDevOtp && <p className="text-xs font-semibold text-amber-900">Development OTP: {profileDevOtp}</p>}
              <div className="flex flex-wrap gap-2">
                <input
                  value={profileOtp}
                  onChange={(event) => setProfileOtp(event.target.value.replace(/\D/g, '').slice(0, 6))}
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="6-digit code"
                  className="w-40 rounded-lg border border-amber-300 px-3 py-2 text-sm"
                />
                <button type="button" disabled={saving || profileOtp.length !== 6} onClick={confirmOwnerConsent} className="rounded-lg bg-amber-800 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
                  Confirm profile ownership
                </button>
                <button type="button" disabled={saving} onClick={startOwnerConsent} className="rounded-lg border border-amber-400 px-4 py-2 text-sm font-bold text-amber-900 disabled:opacity-50">
                  Resend code
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div>
            <h2 className="text-base font-bold text-slate-900">Invite a family delegate</h2>
            <p className="mt-1 text-xs text-slate-600">
              The family member must already have a Bandhanika account. Your consent code is sent to your verified mobile.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-700">
              Family member's account
              <select value={contactType} onChange={(event) => setContactType(event.target.value as 'email' | 'mobile')} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                <option value="email">Email</option>
                <option value="mobile">Mobile number</option>
              </select>
              <input
                value={contact}
                onChange={(event) => setContact(event.target.value)}
                type={contactType === 'email' ? 'email' : 'tel'}
                placeholder={contactType === 'email' ? 'relative@example.com' : '+919876543210'}
                className="mt-2 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Relationship
              <input value={relationship} onChange={(event) => setRelationship(event.target.value.slice(0, 40))} maxLength={40} placeholder="Parent, sibling, relative…" className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </label>
          </div>
          <fieldset>
            <legend className="mb-2 text-xs font-bold text-slate-800">Choose access permissions</legend>
            <div className="space-y-2">
              {SCOPES.map((scope) => (
                <label key={scope.value} className="flex items-start gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={inviteScopes.includes(scope.value)}
                    onChange={() => toggleScope(inviteScopes, scope.value, setInviteScopes)}
                    className="mt-0.5 accent-rose-700"
                  />
                  <span><strong>{scope.label}</strong> — {scope.detail}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <button type="button" disabled={saving} onClick={invite} className="rounded-lg bg-rose-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
            Send invitation
          </button>
          {devOtp && <p className="rounded-lg bg-amber-50 p-3 text-xs font-semibold text-amber-900">Development OTP: {devOtp}</p>}
        </section>

        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div>
            <h2 className="text-base font-bold text-slate-900">Family-assisted label</h2>
            <p className="mt-1 text-xs text-slate-600">This optional label is controlled by you and can be removed at any time.</p>
          </div>
          <label className="flex items-center gap-3 text-sm font-semibold text-slate-800">
            <input type="checkbox" checked={settings?.familyAssistedLabel || false} disabled={saving} onChange={(event) => setLabel(event.target.checked)} className="h-4 w-4 accent-rose-700" />
            Show “Family-assisted” on my profile
          </label>
          {settings?.ownerConsentStatus === 'consented' && <p className="text-xs text-emerald-700">Profile owner consent confirmed.</p>}
        </section>
      </div>

      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">Invitations and active delegates</h2>
        {pendingDelegates.length === 0 && activeDelegates.length === 0 ? (
          <p className="text-sm text-slate-500">No family delegates yet.</p>
        ) : (
          <div className="space-y-4">
            {pendingDelegates.map((grant) => (
              <div key={grant.id} className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/50 p-4">
                <div>
                  <p className="text-sm font-bold text-slate-900">{grant.delegateName} · {grant.relationship}</p>
                  <p className="text-xs text-slate-600">Invitation awaiting your mobile consent · expires {new Date(grant.expiresAt).toLocaleDateString()}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <input
                    value={otpByInvite[grant.id] || ''}
                    onChange={(event) => setOtpByInvite((previous) => ({ ...previous, [grant.id]: event.target.value.replace(/\D/g, '').slice(0, 6) }))}
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="6-digit code"
                    className="w-40 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <button type="button" disabled={saving || (otpByInvite[grant.id] || '').length !== 6} onClick={() => consent(grant.id)} className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">
                    Confirm consent
                  </button>
                  <button type="button" disabled={saving} onClick={() => resendCode(grant.id)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 disabled:opacity-50">
                    Resend code
                  </button>
                  <button type="button" disabled={saving} onClick={() => revoke(grant)} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700 disabled:opacity-50">
                    Cancel invitation
                  </button>
                </div>
              </div>
            ))}

            {activeDelegates.map((grant) => (
              <div key={grant.id} className="space-y-3 rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-slate-900">{grant.delegateName} · {grant.relationship}</p>
                    <p className="text-xs text-slate-600">Active until {new Date(grant.expiresAt).toLocaleDateString()}</p>
                  </div>
                  <button type="button" disabled={saving} onClick={() => revoke(grant)} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700 disabled:opacity-50">
                    Revoke now
                  </button>
                </div>
                <fieldset>
                  <legend className="mb-2 text-xs font-bold text-slate-700">Allowed permissions</legend>
                  <div className="flex flex-wrap gap-x-4 gap-y-2">
                    {SCOPES.map((scope) => (
                      <label key={scope.value} className="flex items-center gap-1.5 text-xs text-slate-700">
                        <input
                          type="checkbox"
                          checked={(scopeEdits[grant.id] || grant.scopes).includes(scope.value)}
                          onChange={() => setScopeEdits((previous) => ({
                            ...previous,
                            [grant.id]: (() => {
                              const current = previous[grant.id] || grant.scopes;
                              const next = current.includes(scope.value)
                                ? current.filter((value) => value !== scope.value)
                                : [...current, scope.value];
                              return next.length ? next : current;
                            })(),
                          }))}
                          className="accent-rose-700"
                        />
                        {scope.label}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <button type="button" disabled={saving || (scopeEdits[grant.id] || grant.scopes).join(',') === grant.scopes.join(',')} onClick={() => saveScopes(grant)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 disabled:opacity-50">
                  Save permissions
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {actingGrants.length > 0 && (
        <section className="space-y-4 rounded-2xl border border-rose-200 bg-white p-5 shadow-sm">
          <div>
            <h2 className="text-base font-bold text-slate-900">Profiles you help manage</h2>
            <p className="mt-1 text-xs text-slate-600">Choose a profile to act only within the permissions its owner granted.</p>
          </div>
          <label className="block text-xs font-semibold text-slate-700">
            Profile
            <select
              value={selectedOwner}
              onChange={(event) => setSelectedOwner(event.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Choose a profile</option>
              {actingGrants.map((grant) => (
                <option key={grant.ownerUserId} value={grant.ownerUserId}>{grant.ownerName} ({grant.matrimonyId})</option>
              ))}
            </select>
          </label>

          {actingGrant && (
            <div className="space-y-4">
              <div role="status" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm font-semibold text-rose-900">
                Acting on behalf of {actingGrant.ownerName} · your relationship: {actingGrant.relationship}
              </div>

              {actingProfile && (
                <div className="space-y-3 rounded-xl border border-slate-200 p-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{actingProfile.fullName} · {actingProfile.matrimonyId}</h3>
                    <p className="text-xs text-slate-600">Profile status: {actingProfile.profileStatus} · {actingProfile.completenessPercent}% complete</p>
                  </div>
                  {actingProfile.scopes.includes('edit_profile') && (
                    <>
                      <label className="block text-xs font-semibold text-slate-700">
                        About the candidate
                        <textarea
                          value={profileEdit.aboutYourself}
                          onChange={(event) => setProfileEdit((current) => ({ ...current, aboutYourself: event.target.value.slice(0, 500) }))}
                          maxLength={500}
                          rows={4}
                          className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        />
                      </label>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {([
                          ['maritalStatus', 'Marital status'],
                          ['heightCm', 'Height (cm)'],
                          ['religion', 'Religion'],
                          ['motherTongue', 'Mother tongue'],
                          ['city', 'City'],
                          ['state', 'State'],
                        ] as const).map(([field, label]) => (
                          <label key={field} className="text-xs font-semibold text-slate-700">
                            {label}
                            <input
                              value={profileEdit[field]}
                              type={field === 'heightCm' ? 'number' : 'text'}
                              min={field === 'heightCm' ? 90 : undefined}
                              max={field === 'heightCm' ? 250 : undefined}
                              onChange={(event) => setProfileEdit((current) => ({ ...current, [field]: event.target.value }))}
                              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            />
                          </label>
                        ))}
                      </div>
                      <button type="button" disabled={saving} onClick={saveActingProfile} className="rounded-lg bg-rose-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-50">
                        Save profile changes
                      </button>
                    </>
                  )}
                  {!actingProfile.scopes.includes('edit_profile') && (
                    <p className="text-xs text-slate-600">View-only access: profile changes are disabled.</p>
                  )}
                </div>
              )}

              {actingGrant.scopes.includes('respond_to_interests') && (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-slate-900">Incoming interests</h3>
                  {interests.length === 0 ? (
                    <p className="text-xs text-slate-500">No pending interest requests.</p>
                  ) : interests.map((interest) => (
                    <div key={interest.id} className="space-y-2 rounded-xl border border-slate-200 p-4">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{interest.sender.fullName} · {interest.sender.matrimonyId}</p>
                        <p className="text-xs text-slate-500">{new Date(interest.createdAt).toLocaleDateString()}</p>
                        {interest.note && <p className="mt-2 whitespace-pre-wrap text-xs text-slate-700">{interest.note}</p>}
                      </div>
                      <p className="text-xs font-semibold text-rose-700">Any response will be labelled as sent by this family delegate.</p>
                      <div className="flex gap-2">
                        <button type="button" disabled={saving} onClick={() => respond(interest.id, 'accept')} className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">Accept</button>
                        <button type="button" disabled={saving} onClick={() => respond(interest.id, 'decline')} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 disabled:opacity-50">Decline</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
