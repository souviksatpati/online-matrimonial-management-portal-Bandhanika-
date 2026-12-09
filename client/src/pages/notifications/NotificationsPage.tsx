import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { interactionService, InAppNotification } from '../../services/interactionService.js';
import { ProfileAvatar } from '../../components/ui/ProfileAvatar.js';
import { HeartLoader } from '../../components/ui/HeartLoader.js';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';

export const NotificationsPage: React.FC = () => {
  const [items, setItems] = useState<InAppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [prefs, setPrefs] = useState<Record<string, boolean> | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [data, p] = await Promise.all([
        interactionService.getNotifications(),
        interactionService.getNotificationPreferences().catch(() => null),
      ]);
      setItems(data.items);
      setUnreadCount(data.unreadCount);
      setPrefs(p);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleMarkAll = async () => {
    await interactionService.markAllNotificationsRead();
    load();
  };

  const handleTogglePref = async (key: string) => {
    if (!prefs) return;
    const updated = await interactionService.updateNotificationPreferences({ [key]: !prefs[key] });
    setPrefs(updated);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <Bell className="w-6 h-6 text-[#C81E3D]" />
            <span>Notifications</span>
            {unreadCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-[#C81E3D] text-white text-xs font-bold">
                {unreadCount} unread
              </span>
            )}
          </h1>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={handleMarkAll}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
          >
            <CheckCheck className="w-4 h-4" /> Mark all read
          </button>
        )}
      </div>

      {loading ? (
        <HeartLoader variant="section" label="Loading notifications..." />
      ) : items.length === 0 ? (
        <div className="p-10 text-center bg-white rounded-2xl border border-slate-200 text-sm text-slate-500">
          No notifications yet.
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((n) => (
            <div
              key={n.id}
              className={`rounded-2xl border p-4 flex items-start justify-between gap-3 text-left ${
                n.isRead ? 'bg-white border-slate-200' : 'bg-rose-50/60 border-rose-200'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                {(n.actorPhotoUrl || n.actorName) && (
                  <ProfileAvatar
                    src={n.actorPhotoUrl}
                    blurDataUrl={n.actorBlurUrl}
                    alt={n.actorName || n.title}
                    sizeClass="w-10 h-10 rounded-full shrink-0"
                  />
                )}
                <div className="space-y-1 min-w-0">
                  <p className="text-sm font-bold text-slate-900">{n.title}</p>
                  <p className="text-xs text-slate-600">{n.body}</p>
                  <div className="flex items-center gap-3 pt-1">
                  {n.linkUrl && (
                    <Link
                      to={n.linkUrl}
                      onClick={() => !n.isRead && interactionService.markNotificationRead(n.id)}
                      className="text-xs font-bold text-[#C81E3D] hover:underline"
                    >
                      View
                    </Link>
                  )}
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={async () => {
                        await interactionService.markNotificationRead(n.id);
                        load();
                      }}
                      className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                    >
                      Mark read
                    </button>
                  )}
                </div>
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await interactionService.deleteNotification(n.id);
                  load();
                }}
                className="p-1.5 text-slate-400 hover:text-rose-600"
                aria-label="Delete notification"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {prefs && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 text-left">
          <h2 className="text-sm font-extrabold text-slate-900">In-App Notification Preferences</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            {[
              ['interestReceived', 'New interest received'],
              ['interestAccepted', 'Interest accepted'],
              ['interestDeclined', 'Interest declined'],
              ['interestExpiring', 'Pending interest reminders'],
              ['connectionEnded', 'Connection ended'],
              ['contactShareRequest', 'Contact share requests'],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={!!prefs[key]}
                  onChange={() => handleTogglePref(key)}
                  className="rounded text-rose-600"
                />
                <span className="text-slate-700 font-medium">{label}</span>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
