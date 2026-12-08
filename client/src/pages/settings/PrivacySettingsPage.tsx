import React, { useEffect, useState } from 'react';
import { settingsService, PrivacySettings, HiddenFromRule } from '../../services/settingsService.js';

export const PrivacySettingsPage: React.FC = () => {
  const [settings, setSettings] = useState<PrivacySettings | null>(null);
  const [rules, setRules] = useState<HiddenFromRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // New rule state
  const [newRuleType, setNewRuleType] = useState<'matrimony_id' | 'city' | 'employer'>('matrimony_id');
  const [newRuleValue, setNewRuleValue] = useState('');
  const [ruleSubmitting, setRuleSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([settingsService.getPrivacySettings(), settingsService.getHiddenFromRules()])
      .then(([s, r]) => {
        setSettings(s);
        setRules(r);
      })
      .catch((err) => setMessage({ type: 'error', text: err.message }))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setMessage(null);
    try {
      const updated = await settingsService.updatePrivacySettings(settings);
      setSettings(updated);
      setMessage({ type: 'success', text: 'Privacy settings saved successfully.' });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleAddRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRuleValue.trim()) return;
    setRuleSubmitting(true);
    setMessage(null);
    try {
      const created = await settingsService.addHiddenFromRule(newRuleType, newRuleValue.trim());
      setRules([created, ...rules]);
      setNewRuleValue('');
      setMessage({ type: 'success', text: 'Silent profile hide rule created.' });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setRuleSubmitting(false);
    }
  };

  const handleDeleteRule = async (id: string) => {
    try {
      await settingsService.deleteHiddenFromRule(id);
      setRules(rules.filter((r) => r.id !== id));
      setMessage({ type: 'success', text: 'Rule deleted.' });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center p-6">
        <div className="text-gray-500 font-medium">Loading privacy settings...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-serif font-bold text-gray-900">Privacy & Visibility</h1>
          <p className="text-sm text-gray-600 mt-1">
            Control who can see your matrimonial profile, send you interests, and reach out to you.
          </p>
        </div>

        {message && (
          <div
            className={`p-4 rounded-xl text-sm ${
              message.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
            }`}
          >
            {message.text}
          </div>
        )}

        <form onSubmit={handleSave} className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-neutral-200 space-y-6">
          <h2 className="text-lg font-semibold text-gray-900 border-b pb-3">Profile Discovery & Contact Rules</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name Display (Before Connection)</label>
              <select
                value={(settings as any)?.nameDisplay || 'first_initial'}
                onChange={(e) => setSettings({ ...settings!, nameDisplay: e.target.value } as any)}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-rose-500 focus:outline-none"
              >
                <option value="first_initial">First name + last initial (e.g. Aarav S.)</option>
                <option value="full_name">Full name</option>
                <option value="initials_only">Initials only (e.g. A. S.)</option>
              </select>
              <p className="text-xs text-gray-500 mt-1">Full name is always shown to accepted connections.</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Profile Visibility</label>
              <select
                value={settings?.profileVisibility || 'everyone'}
                onChange={(e) => setSettings({ ...settings!, profileVisibility: e.target.value as any })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-rose-500 focus:outline-none"
              >
                <option value="everyone">Visible to all registered eligible members</option>
                <option value="connections">Visible to accepted connections only</option>
                <option value="hidden">Hidden from search & recommendations</option>
              </select>
              <p className="text-xs text-gray-500 mt-1">Never shown to anonymous web visitors or search engines.</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Who Can Send Me Interests</label>
              <select
                value={settings?.whoCanSendInterests || 'all'}
                onChange={(e) => setSettings({ ...settings!, whoCanSendInterests: e.target.value as any })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-rose-500 focus:outline-none"
              >
                <option value="all">All eligible registered members</option>
                <option value="verified_only">Verified profiles only (Level 1+)</option>
                <option value="must_haves_only">Profiles meeting all my Must-Have preferences</option>
                <option value="with_photo_only">Profiles with approved photo only</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">First Message Rule in Chat</label>
              <select
                value={settings?.firstMessageControl || 'either'}
                onChange={(e) => setSettings({ ...settings!, firstMessageControl: e.target.value as any })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-rose-500 focus:outline-none"
              >
                <option value="either">Either person can start the conversation</option>
                <option value="initiator_only">Only the interest initiator can start</option>
                <option value="recipient_only">Only the interest recipient can start</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Contact Details Visibility</label>
              <select
                value={settings?.contactVisibility || 'only_me'}
                onChange={(e) => setSettings({ ...settings!, contactVisibility: e.target.value as any })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-rose-500 focus:outline-none"
              >
                <option value="only_me">Private (Per-request consent only)</option>
                <option value="connections">Accepted connections only</option>
              </select>
              <p className="text-xs text-gray-500 mt-1">Phone and email are hidden by default under DPDP rules.</p>
            </div>
          </div>

          <h2 className="text-lg font-semibold text-gray-900 border-b pt-4 pb-3">Presence & Activity Toggles</h2>
          <div className="space-y-4">
            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={settings?.pauseInterests || false}
                onChange={(e) => setSettings({ ...settings!, pauseInterests: e.target.checked })}
                className="w-4 h-4 text-rose-600 rounded border-gray-300 focus:ring-rose-500"
              />
              <span className="text-sm font-medium text-gray-800">
                Pause new interests (temporarily stop receiving new requests)
              </span>
            </label>

            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={settings?.showOnlineStatus ?? true}
                onChange={(e) => setSettings({ ...settings!, showOnlineStatus: e.target.checked })}
                className="w-4 h-4 text-rose-600 rounded border-gray-300 focus:ring-rose-500"
              />
              <span className="text-sm font-medium text-gray-800">Show online status indicator</span>
            </label>

            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={settings?.showLastSeen ?? true}
                onChange={(e) => setSettings({ ...settings!, showLastSeen: e.target.checked })}
                className="w-4 h-4 text-rose-600 rounded border-gray-300 focus:ring-rose-500"
              />
              <span className="text-sm font-medium text-gray-800">Show last active time on profile</span>
            </label>

            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={settings?.profileViewVisibility ?? true}
                onChange={(e) => setSettings({ ...settings!, profileViewVisibility: e.target.checked })}
                className="w-4 h-4 text-rose-600 rounded border-gray-300 focus:ring-rose-500"
              />
              <span className="text-sm font-medium text-gray-800">
                Participate in profile visit history (reciprocal "Who Viewed Me")
              </span>
            </label>
          </div>

          <div className="pt-4 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-[#C81E3D] hover:bg-[#b01a35] text-white font-medium rounded-xl shadow-sm transition disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Privacy Settings'}
            </button>
          </div>
        </form>

        {/* Hide My Profile From Specific People */}
        <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-neutral-200 space-y-6">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Hide My Profile From Specific People (Silent & Mutual)</h2>
            <p className="text-xs text-gray-600 mt-1">
              Prevent relatives, colleagues, or exes from discovering your profile. Neither side will see the other in search or recommendations.
            </p>
          </div>

          <form onSubmit={handleAddRule} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <select
                value={newRuleType}
                onChange={(e) => setNewRuleType(e.target.value as any)}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-rose-500 text-sm"
              >
                <option value="matrimony_id">Specific Matrimony ID (e.g. BDM123456)</option>
                <option value="city">Specific City (e.g. Kolkata, Bengaluru)</option>
                <option value="employer">Specific Employer (e.g. TCS, Infosys)</option>
              </select>
            </div>
            <div>
              <input
                type="text"
                placeholder="Enter ID, city, or employer name..."
                value={newRuleValue}
                onChange={(e) => setNewRuleValue(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-rose-500 text-sm"
              />
            </div>
            <div>
              <button
                type="submit"
                disabled={ruleSubmitting || !newRuleValue.trim()}
                className="w-full px-4 py-2 bg-neutral-900 hover:bg-neutral-800 text-white rounded-lg text-sm font-medium transition disabled:opacity-50"
              >
                {ruleSubmitting ? 'Adding...' : 'Add Hide Rule'}
              </button>
            </div>
          </form>

          {rules.length === 0 ? (
            <div className="text-center py-6 text-sm text-gray-500 border border-dashed rounded-xl">
              No active hide rules. Your profile follows standard search visibility.
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {rules.map((r) => (
                <div key={r.id} className="py-3 flex items-center justify-between text-sm">
                  <div>
                    <span className="font-semibold text-gray-800 uppercase tracking-wide text-xs bg-neutral-100 px-2 py-0.5 rounded mr-2">
                      {r.ruleType.replace('_', ' ')}
                    </span>
                    <span className="text-gray-900 font-medium">{r.matchValue}</span>
                    <span className="text-xs text-gray-400 ml-2">Added {new Date(r.createdAt).toLocaleDateString()}</span>
                  </div>
                  <button
                    onClick={() => handleDeleteRule(r.id)}
                    className="text-xs text-rose-600 hover:text-rose-800 font-medium px-2 py-1 rounded"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
