import React, { useEffect, useState } from 'react';
import { settingsService, NotificationPreferences } from '../../services/settingsService.js';

export const NotificationPreferencesPage: React.FC = () => {
  const [prefs, setPrefs] = useState<NotificationPreferences | null>(null);
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    Promise.all([
      settingsService.getNotificationPreferences(),
      settingsService.getDeliveryLogs(1, 15),
    ])
      .then(([p, l]) => {
        setPrefs(p);
        setLogs(l.logs || []);
      })
      .catch((err) => setMessage({ type: 'error', text: err.message }))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prefs) return;
    setSaving(true);
    setMessage(null);
    try {
      const updated = await settingsService.updateNotificationPreferences(prefs);
      setPrefs(updated);
      setMessage({ type: 'success', text: 'Notification preferences updated successfully.' });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center p-6">
        <div className="text-gray-500 font-medium">Loading notification settings...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-serif font-bold text-gray-900">Notification Channels & Alerts</h1>
          <p className="text-sm text-gray-600 mt-1">
            Configure how and when Bandhanika sends you interest updates, messages, and security notices.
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

        <form onSubmit={handleSave} className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-neutral-200 space-y-8">
          {/* Active Channels */}
          <div>
            <h2 className="text-lg font-semibold text-gray-900 border-b pb-3">Delivery Channels</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
              <label className="flex items-start gap-3 p-4 border rounded-xl hover:bg-neutral-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={prefs?.emailEnabled ?? true}
                  onChange={(e) => setPrefs({ ...prefs!, emailEnabled: e.target.checked })}
                  className="mt-1 w-4 h-4 text-rose-600 rounded"
                />
                <div>
                  <div className="font-medium text-sm text-gray-900">Email Notifications</div>
                  <div className="text-xs text-gray-500">Transactional alerts & match digests</div>
                </div>
              </label>

              <label className="flex items-start gap-3 p-4 border rounded-xl hover:bg-neutral-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={prefs?.smsEnabled ?? true}
                  onChange={(e) => setPrefs({ ...prefs!, smsEnabled: e.target.checked })}
                  className="mt-1 w-4 h-4 text-rose-600 rounded"
                />
                <div>
                  <div className="font-medium text-sm text-gray-900">SMS Alerts</div>
                  <div className="text-xs text-gray-500">DLT registered TRAI-compliant texts</div>
                </div>
              </label>

              <label className="flex items-start gap-3 p-4 border rounded-xl hover:bg-neutral-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={prefs?.whatsappEnabled ?? false}
                  onChange={(e) => setPrefs({ ...prefs!, whatsappEnabled: e.target.checked })}
                  className="mt-1 w-4 h-4 text-rose-600 rounded"
                />
                <div>
                  <div className="font-medium text-sm text-gray-900">WhatsApp Alerts</div>
                  <div className="text-xs text-gray-500">Official WhatsApp Business updates</div>
                </div>
              </label>
            </div>
          </div>

          {/* Event Toggles */}
          <div>
            <h2 className="text-lg font-semibold text-gray-900 border-b pb-3">Alert Types</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={prefs?.interestReceived ?? true}
                  onChange={(e) => setPrefs({ ...prefs!, interestReceived: e.target.checked })}
                  className="w-4 h-4 text-rose-600 rounded"
                />
                <span className="text-sm text-gray-800">New interest received</span>
              </label>

              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={prefs?.interestAccepted ?? true}
                  onChange={(e) => setPrefs({ ...prefs!, interestAccepted: e.target.checked })}
                  className="w-4 h-4 text-rose-600 rounded"
                />
                <span className="text-sm text-gray-800">Interest accepted</span>
              </label>

              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={prefs?.interestExpiring ?? true}
                  onChange={(e) => setPrefs({ ...prefs!, interestExpiring: e.target.checked })}
                  className="w-4 h-4 text-rose-600 rounded"
                />
                <span className="text-sm text-gray-800">Pending interest expiring soon</span>
              </label>

              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={prefs?.messageReceived ?? true}
                  onChange={(e) => setPrefs({ ...prefs!, messageReceived: e.target.checked })}
                  className="w-4 h-4 text-rose-600 rounded"
                />
                <span className="text-sm text-gray-800">New chat message</span>
              </label>

              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={prefs?.newRecommendation ?? true}
                  onChange={(e) => setPrefs({ ...prefs!, newRecommendation: e.target.checked })}
                  className="w-4 h-4 text-rose-600 rounded"
                />
                <span className="text-sm text-gray-800">Daily match recommendations</span>
              </label>

              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={prefs?.securityAlerts ?? true}
                  disabled
                  className="w-4 h-4 text-rose-600 rounded opacity-60"
                />
                <span className="text-sm text-gray-800">
                  Critical security alerts <span className="text-xs text-rose-600 font-medium">(Mandatory)</span>
                </span>
              </label>
            </div>
          </div>

          {/* Quiet Hours & Frequency */}
          <div>
            <h2 className="text-lg font-semibold text-gray-900 border-b pb-3">Quiet Hours & Digest Frequency</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-4">
              <div>
                <label className="flex items-center gap-2 mb-2">
                  <input
                    type="checkbox"
                    checked={prefs?.quietHoursEnabled ?? false}
                    onChange={(e) => setPrefs({ ...prefs!, quietHoursEnabled: e.target.checked })}
                    className="w-4 h-4 text-rose-600 rounded"
                  />
                  <span className="text-sm font-medium text-gray-800">Enable Quiet Hours</span>
                </label>
                <div className="grid grid-cols-2 gap-3 pl-6">
                  <div>
                    <span className="text-xs text-gray-500 block mb-1">From</span>
                    <input
                      type="time"
                      value={prefs?.quietHoursStart || '22:00'}
                      onChange={(e) => setPrefs({ ...prefs!, quietHoursStart: e.target.value })}
                      disabled={!prefs?.quietHoursEnabled}
                      className="w-full px-2 py-1.5 border rounded text-sm disabled:opacity-40"
                    />
                  </div>
                  <div>
                    <span className="text-xs text-gray-500 block mb-1">To</span>
                    <input
                      type="time"
                      value={prefs?.quietHoursEnd || '07:00'}
                      onChange={(e) => setPrefs({ ...prefs!, quietHoursEnd: e.target.value })}
                      disabled={!prefs?.quietHoursEnabled}
                      className="w-full px-2 py-1.5 border rounded text-sm disabled:opacity-40"
                    />
                  </div>
                </div>
                <p className="text-xs text-gray-500 pl-6 mt-1">Non-security notifications are suppressed during these hours.</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email Digest Frequency</label>
                <select
                  value={prefs?.digestFrequency || 'instant'}
                  onChange={(e) => setPrefs({ ...prefs!, digestFrequency: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-rose-500 text-sm"
                >
                  <option value="instant">Instant (Send immediately)</option>
                  <option value="daily">Daily Morning Digest</option>
                  <option value="weekly">Weekly Digest</option>
                </select>
              </div>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-[#C81E3D] hover:bg-[#b01a35] text-white font-medium rounded-xl shadow-sm transition disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Notification Preferences'}
            </button>
          </div>
        </form>

        {/* Delivery Logs Audit */}
        <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-neutral-200 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Recent Notification Delivery Logs</h2>
          <p className="text-xs text-gray-500">
            For transparency and trust, here is your delivery audit log. Sensitive contact numbers and email addresses are masked.
          </p>

          {logs.length === 0 ? (
            <div className="text-center py-6 text-sm text-gray-500 border border-dashed rounded-xl">
              No recent delivery events logged.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b text-xs font-semibold text-gray-500 uppercase">
                    <th className="py-2.5">Date & Time</th>
                    <th>Channel</th>
                    <th>Event</th>
                    <th>Recipient</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {logs.map((log: any) => (
                    <tr key={log.id} className="text-xs">
                      <td className="py-2.5 text-gray-600">{new Date(log.sentAt).toLocaleString()}</td>
                      <td>
                        <span className="uppercase text-[10px] font-bold bg-neutral-100 px-1.5 py-0.5 rounded text-gray-700">
                          {log.channel}
                        </span>
                      </td>
                      <td className="text-gray-800 font-medium">{log.eventType.replace(/_/g, ' ')}</td>
                      <td className="font-mono text-gray-500">{log.recipientMasked}</td>
                      <td>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            log.status === 'delivered'
                              ? 'bg-emerald-100 text-emerald-800'
                              : log.status.includes('suppressed')
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {log.status.replace(/_/g, ' ')}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
