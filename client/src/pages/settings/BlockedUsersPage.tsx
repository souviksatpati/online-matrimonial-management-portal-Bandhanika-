import React, { useEffect, useState } from 'react';
import { settingsService, BlockedUserItem } from '../../services/settingsService.js';

export const BlockedUsersPage: React.FC = () => {
  const [blocked, setBlocked] = useState<BlockedUserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadBlocks = () => {
    setLoading(true);
    settingsService
      .getBlockedUsers()
      .then((data) => setBlocked(data || []))
      .catch((err) => setMessage({ type: 'error', text: err.message }))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadBlocks();
  }, []);

  const handleUnblock = async (targetUserId: string, matrimonyId: string) => {
    if (!window.confirm(`Unblock member ${matrimonyId}? They will be able to see your public profile again.`)) return;
    try {
      await settingsService.unblockUser(targetUserId);
      setBlocked(blocked.filter((b) => b.targetUserId !== targetUserId));
      setMessage({ type: 'success', text: `Unblocked member ${matrimonyId}.` });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center p-6">
        <div className="text-gray-500 font-medium">Loading blocked members...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-serif font-bold text-gray-900">Blocked Members</h1>
          <p className="text-sm text-gray-600 mt-1">
            Blocked members cannot find your profile, view your photos, send you interest requests, or message you.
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

        <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-neutral-200">
          {blocked.length === 0 ? (
            <div className="text-center py-12">
              <span className="text-3xl">🛡️</span>
              <h3 className="mt-3 text-base font-semibold text-gray-800">No Blocked Members</h3>
              <p className="mt-1 text-xs text-gray-500 max-w-sm mx-auto">
                You have not blocked any profiles. You can block anyone directly from their profile card or chat menu.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {blocked.map((item) => (
                <div key={item.id} className="py-4 flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="font-semibold text-gray-900 text-sm">{item.matrimonyId}</div>
                    <div className="text-xs text-gray-500 capitalize">
                      {item.gender} {item.age ? `• ${item.age} yrs` : ''} • Blocked on {new Date(item.blockedAt).toLocaleDateString()}
                    </div>
                  </div>
                  <button
                    onClick={() => handleUnblock(item.targetUserId, item.matrimonyId)}
                    className="px-3.5 py-1.5 border border-gray-300 hover:border-gray-400 rounded-lg text-xs font-semibold text-gray-700 hover:bg-neutral-50 transition"
                  >
                    Unblock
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
