import React, { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService.js';

export const AdminCmsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'settings' | 'cms'>('settings');
  const [settings, setSettings] = useState<any | null>(null);
  const [cmsItems, setCmsItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // New CMS Form
  const [cmsSlug, setCmsSlug] = useState('');
  const [cmsType, setCmsType] = useState('faq');
  const [cmsTitle, setCmsTitle] = useState('');
  const [cmsBody, setCmsBody] = useState('');
  const [consentConfirmed, setConsentConfirmed] = useState(false);
  const [isPublished, setIsPublished] = useState(true);

  const loadData = () => {
    setLoading(true);
    Promise.all([adminService.getSystemSettings(), adminService.getCmsItems()])
      .then(([s, items]) => {
        setSettings(s);
        setCmsItems(items || []);
      })
      .catch((err) => setFeedbackMsg({ type: 'error', text: err.message }))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleWeightChange = (key: string, val: number) => {
    if (!settings) return;
    const newWeights = { ...settings.matching_weights, [key]: val };
    setSettings({ ...settings, matching_weights: newWeights });
  };

  const handleSaveWeights = async () => {
    try {
      await adminService.updateSystemSetting('matching_weights', settings.matching_weights);
      setFeedbackMsg({ type: 'success', text: 'Matching weights updated successfully (D10).' });
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message });
    }
  };

  const handleToggleSetting = async (key: string, currentValue: boolean) => {
    const newValue = !currentValue;
    try {
      await adminService.updateSystemSetting(key, newValue);
      setSettings((prev: any) => ({ ...prev, [key]: newValue }));
      setFeedbackMsg({ type: 'success', text: `Setting '${key}' updated to ${newValue}.` });
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message });
    }
  };

  const handleCreateCms = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cmsSlug.trim() || !cmsTitle.trim() || !cmsBody.trim()) return;

    if (cmsType === 'success_story' && isPublished && !consentConfirmed) {
      setFeedbackMsg({
        type: 'error',
        text: 'Success stories cannot be published without recorded user consent (D11).',
      });
      return;
    }

    try {
      await adminService.upsertCmsItem({
        slug: cmsSlug.trim(),
        contentType: cmsType,
        title: cmsTitle.trim(),
        body: cmsBody.trim(),
        metadata: cmsType === 'success_story' ? { consentConfirmed } : {},
        isPublished,
      });
      setFeedbackMsg({ type: 'success', text: `CMS content '${cmsSlug}' published successfully.` });
      setCmsSlug('');
      setCmsTitle('');
      setCmsBody('');
      setConsentConfirmed(false);
      loadData();
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">CMS & System Configuration</h2>
          <p className="text-xs text-slate-500 mt-1">
            Manage dynamic matching weights, manual approval policies, and public CMS content (D10, D11, D12).
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setActiveTab('settings')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'settings'
                ? 'bg-rose-50 text-[#C81E3D] border border-rose-200'
                : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900'
            }`}
          >
            System Settings (D10)
          </button>
          <button
            onClick={() => setActiveTab('cms')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'cms'
                ? 'bg-rose-50 text-[#C81E3D] border border-rose-200'
                : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900'
            }`}
          >
            CMS Content Manager
          </button>
        </div>
      </div>

      {feedbackMsg && (
        <div
          className={`p-3 rounded-lg text-sm flex items-center justify-between ${
            feedbackMsg.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          <span>{feedbackMsg.text}</span>
          <button onClick={() => setFeedbackMsg(null)} className="text-xs opacity-75 hover:opacity-100">
            ✕
          </button>
        </div>
      )}

      {loading && !settings ? (
        <div className="p-8 text-center text-slate-500">Loading settings...</div>
      ) : activeTab === 'settings' ? (
        <div className="space-y-6">
          {/* Policy Toggles */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Operational Policy Toggles
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 flex items-center justify-between">
                <div>
                  <div className="font-semibold text-slate-900">Manual Profile Approval Required (D9)</div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    When enabled, new profiles require verification admin review before search indexation.
                  </p>
                </div>
                <button
                  onClick={() =>
                    handleToggleSetting(
                      'manual_profile_approval_required',
                      settings?.manual_profile_approval_required
                    )
                  }
                  className={`px-3 py-1 rounded text-xs font-bold transition-colors ${
                    settings?.manual_profile_approval_required
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {settings?.manual_profile_approval_required ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 flex items-center justify-between">
                <div>
                  <div className="font-semibold text-slate-900">Enforce Male 21 Age Rule (D11 / PRD 2.4)</div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Prohibit male profiles under 21 years from sending or receiving interest requests.
                  </p>
                </div>
                <button
                  onClick={() =>
                    handleToggleSetting('enforce_male_21_age_rule', settings?.enforce_male_21_age_rule)
                  }
                  className={`px-3 py-1 rounded text-xs font-bold transition-colors ${
                    settings?.enforce_male_21_age_rule
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {settings?.enforce_male_21_age_rule ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>
          </div>

          {/* D10 Matching Weights */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-sm">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  D10 Configurable Match Weights (Total: 100)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Preference similarity scoring criteria (PRD §6). Never exposes another user's preferences.
                </p>
              </div>
              <button
                onClick={handleSaveWeights}
                className="px-4 py-1.5 bg-[#C81E3D] hover:bg-[#a81832] text-white rounded text-xs font-semibold"
              >
                Save Weights
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              {settings?.matching_weights &&
                Object.entries(settings.matching_weights).map(([k, v]) => (
                  <div key={k} className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1">
                    <label className="font-semibold text-slate-700 capitalize">{k}</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={v as number}
                      onChange={(e) => handleWeightChange(k, parseInt(e.target.value, 10) || 0)}
                      className="w-full p-2 bg-white border border-slate-300 rounded text-xs text-slate-900"
                    />
                  </div>
                ))}
            </div>
          </div>
        </div>
      ) : (
        /* CMS Tab */
        <div className="space-y-6">
          {/* Create CMS Item Form */}
          <form onSubmit={handleCreateCms} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Create / Update CMS Content
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Slug (Unique URL Key)
                </label>
                <input
                  type="text"
                  required
                  value={cmsSlug}
                  onChange={(e) => setCmsSlug(e.target.value)}
                  placeholder="e.g. faq-safety or banner-welcome"
                  className="w-full p-2 bg-white border border-slate-300 rounded text-xs text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Content Type
                </label>
                <select
                  value={cmsType}
                  onChange={(e) => setCmsType(e.target.value)}
                  className="w-full p-2 bg-white border border-slate-300 rounded text-xs text-slate-900"
                >
                  <option value="faq">FAQ</option>
                  <option value="banner">Banner</option>
                  <option value="announcement">Announcement</option>
                  <option value="page">Static Page</option>
                  <option value="success_story">Success Story (D11 Consent Required)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={cmsTitle}
                  onChange={(e) => setCmsTitle(e.target.value)}
                  placeholder="Headline or Question..."
                  className="w-full p-2 bg-white border border-slate-300 rounded text-xs text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Body Content
              </label>
              <textarea
                required
                value={cmsBody}
                onChange={(e) => setCmsBody(e.target.value)}
                placeholder="Content body or answer markdown..."
                rows={4}
                className="w-full p-2.5 bg-white border border-slate-300 rounded text-xs text-slate-900"
              />
            </div>

            {cmsType === 'success_story' && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-center space-x-2 text-xs">
                <input
                  type="checkbox"
                  id="consent"
                  checked={consentConfirmed}
                  onChange={(e) => setConsentConfirmed(e.target.checked)}
                  className="rounded bg-white border-slate-300 text-[#C81E3D]"
                />
                <label htmlFor="consent" className="text-amber-800">
                  I confirm that both users have given explicit, recorded consent to publish their success story (D11).
                </label>
              </div>
            )}

            <div className="flex justify-between items-center pt-2">
              <label className="flex items-center space-x-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                />
                <span>Publish Immediately</span>
              </label>
              <button
                type="submit"
                className="px-4 py-2 bg-[#C81E3D] hover:bg-[#a81832] text-white rounded text-xs font-semibold"
              >
                Save & Publish Item
              </button>
            </div>
          </form>

          {/* CMS Items List */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Title & Slug</th>
                  <th className="py-3 px-4">Author</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cmsItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 uppercase text-[11px] font-semibold text-[#C81E3D]">
                      {item.contentType}
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-slate-900 font-medium">{item.title}</div>
                      <div className="text-[11px] font-mono text-slate-500">/{item.slug}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{item.authorAdmin?.fullName}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                          item.isPublished
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {item.isPublished ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500">
                      {new Date(item.updatedAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
