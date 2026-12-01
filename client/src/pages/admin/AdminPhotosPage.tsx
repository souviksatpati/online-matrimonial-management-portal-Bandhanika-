import React, { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService.js';

export const AdminPhotosPage: React.FC = () => {
  const [photos, setPhotos] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadPhotos = () => {
    setLoading(true);
    adminService
      .getPendingPhotos(1, 24)
      .then((data) => {
        setPhotos(data.photos || []);
        setTotal(data.total || 0);
      })
      .catch((err) => {
        setFeedbackMsg({ type: 'error', text: err.message });
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadPhotos();
  }, []);

  const handleReview = async (photoId: string, action: 'approve' | 'reject') => {
    try {
      await adminService.reviewPhoto(photoId, action);
      setFeedbackMsg({ type: 'success', text: `Photo successfully ${action}ed.` });
      loadPhotos();
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Photo Moderation Queue</h2>
          <p className="text-xs text-slate-400 mt-1">
            Review uploaded photos for compliance (Step 3 / Step 7). Reject inappropriate or ID-card uploads.
          </p>
        </div>
        <span className="text-xs bg-rose-950 text-rose-300 px-3 py-1.5 rounded-lg border border-rose-800 font-semibold">
          {total} Photos Pending
        </span>
      </div>

      {feedbackMsg && (
        <div
          className={`p-3 rounded-lg text-sm flex items-center justify-between ${
            feedbackMsg.type === 'success'
              ? 'bg-emerald-950 text-emerald-200 border border-emerald-800'
              : 'bg-rose-950 text-rose-200 border border-rose-800'
          }`}
        >
          <span>{feedbackMsg.text}</span>
          <button onClick={() => setFeedbackMsg(null)} className="text-xs opacity-75 hover:opacity-100">
            ✕
          </button>
        </div>
      )}

      {loading ? (
        <div className="p-12 text-center text-slate-400">Loading photo moderation queue...</div>
      ) : photos.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center text-slate-500">
          <span className="text-3xl block mb-2">📷</span>
          <p className="text-sm">No photos currently pending moderation.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {photos.map((photo) => (
            <div
              key={photo.id}
              className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden flex flex-col shadow-lg"
            >
              {/* Photo Image Preview */}
              <div className="aspect-square bg-slate-950 relative flex items-center justify-center overflow-hidden">
                <img
                  src={`/api/photos/view/${photo.id}`}
                  alt="Uploaded preview"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    // Fallback visual if signed link expired or in local dev stub
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
                <div className="absolute top-2 left-2 bg-slate-950/80 px-2 py-0.5 rounded text-[10px] text-slate-300 border border-slate-700">
                  {photo.isMain ? 'Main Photo' : 'Gallery'}
                </div>
              </div>

              {/* Info & Actions */}
              <div className="p-3.5 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="text-xs font-semibold text-slate-200 truncate">
                    {photo.user?.fullName}
                  </div>
                  <div className="text-[11px] font-mono text-slate-400">{photo.user?.matrimonyId}</div>
                  <div className="text-[10px] text-slate-500 mt-1">
                    Dimensions: {photo.width}x{photo.height}px | WebP
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800">
                  <button
                    onClick={() => handleReview(photo.id, 'reject')}
                    className="py-1.5 px-2 bg-rose-900/60 hover:bg-rose-800 text-rose-200 rounded text-xs font-semibold border border-rose-700 transition-colors"
                  >
                    Reject
                  </button>
                  <button
                    onClick={() => handleReview(photo.id, 'approve')}
                    className="py-1.5 px-2 bg-emerald-700 hover:bg-emerald-600 text-white rounded text-xs font-semibold transition-colors"
                  >
                    Approve
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
