import React, { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService.js';

export const AdminProfilesPage: React.FC = () => {
  const [profiles, setProfiles] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedProfile, setSelectedProfile] = useState<any | null>(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [correctionsModalOpen, setCorrectionsModalOpen] = useState(false);
  const [actionReason, setActionReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadProfiles = () => {
    setLoading(true);
    adminService
      .getPendingProfiles(1, 20)
      .then((data) => {
        setProfiles(data.profiles || []);
        setTotal(data.total || 0);
      })
      .catch((err) => {
        setFeedbackMsg({ type: 'error', text: err.message });
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProfiles();
  }, []);

  const handleInspect = async (userId: string) => {
    try {
      const data = await adminService.getProfileReviewDetails(userId);
      setSelectedProfile(data);
      setDetailModalOpen(true);
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message });
    }
  };

  const handleApprove = async (userId: string) => {
    setSubmitting(true);
    try {
      await adminService.approveProfile(userId);
      setFeedbackMsg({ type: 'success', text: 'Profile approved and published to search!' });
      setDetailModalOpen(false);
      loadProfiles();
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async () => {
    if (!actionReason.trim()) return;
    setSubmitting(true);
    try {
      await adminService.rejectProfile(selectedProfile.userId, actionReason);
      setFeedbackMsg({ type: 'success', text: 'Profile marked as rejected and user notified.' });
      setRejectModalOpen(false);
      setDetailModalOpen(false);
      setActionReason('');
      loadProfiles();
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestCorrections = async () => {
    if (!actionReason.trim()) return;
    setSubmitting(true);
    try {
      await adminService.requestCorrections(selectedProfile.userId, actionReason);
      setFeedbackMsg({ type: 'success', text: 'Corrections requested. Profile returned to draft.' });
      setCorrectionsModalOpen(false);
      setDetailModalOpen(false);
      setActionReason('');
      loadProfiles();
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Pending Profile Review Queue</h2>
          <p className="text-xs text-slate-400 mt-1">
            Review applicant profiles before publication (§4.5, D9). Admins cannot edit applicant content.
          </p>
        </div>
        <span className="text-xs bg-amber-950 text-amber-300 px-3 py-1.5 rounded-lg border border-amber-800 font-semibold">
          {total} Pending Approval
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

      {/* Profiles Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
        {loading ? (
          <div className="p-8 text-center text-slate-400">Loading pending profiles...</div>
        ) : profiles.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <span className="text-3xl block mb-2">🎉</span>
            <p className="text-sm">No profiles currently pending review!</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-850/80 text-slate-400 uppercase tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Applicant</th>
                  <th className="py-3 px-4">Matrimony ID</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Completeness</th>
                  <th className="py-3 px-4">Submitted</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {profiles.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-850/50 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-200">{p.user?.fullName}</div>
                      <div className="text-[11px] text-slate-500 capitalize">{p.user?.gender}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-300">{p.user?.matrimonyId}</td>
                    <td className="py-3.5 px-4">
                      <span className="bg-amber-950 text-amber-300 px-2 py-0.5 rounded text-[11px] font-medium border border-amber-800/80">
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center space-x-2">
                        <div className="w-16 bg-slate-800 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-emerald-500 h-1.5 rounded-full"
                            style={{ width: `${p.completenessPercent}%` }}
                          ></div>
                        </div>
                        <span className="text-slate-400">{p.completenessPercent}%</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">
                      {new Date(p.updatedAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2">
                      <button
                        onClick={() => handleInspect(p.userId)}
                        className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded font-medium border border-slate-700"
                      >
                        Inspect
                      </button>
                      <button
                        onClick={() => handleApprove(p.userId)}
                        disabled={submitting}
                        className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-600 text-white rounded font-medium shadow"
                      >
                        Approve
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Inspect Detail Modal */}
      {detailModalOpen && selectedProfile && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4">
            <div className="flex justify-between items-start border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-lg font-bold text-white">{selectedProfile.user?.fullName}</h3>
                <p className="text-xs text-slate-400">
                  Matrimony ID: {selectedProfile.user?.matrimonyId} | Status: {selectedProfile.status}
                </p>
              </div>
              <button
                onClick={() => setDetailModalOpen(false)}
                className="text-slate-400 hover:text-white text-lg"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
                <span className="font-semibold text-slate-400 uppercase">Personal</span>
                <p className="text-slate-200">
                  Religion: {selectedProfile.user?.personalDetail?.religion || 'N/A'} (
                  {selectedProfile.user?.personalDetail?.motherTongue || 'N/A'})
                </p>
                <p className="text-slate-200">
                  Marital: {selectedProfile.user?.personalDetail?.maritalStatus || 'N/A'}
                </p>
                <p className="text-slate-200">
                  Height: {selectedProfile.user?.personalDetail?.heightFtIn || 'N/A'}
                </p>
              </div>
              <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
                <span className="font-semibold text-slate-400 uppercase">Career & Education</span>
                <p className="text-slate-200">
                  Occupation:{' '}
                  {selectedProfile.user?.careerDetails?.[0]?.designation ||
                    selectedProfile.user?.careerDetails?.[0]?.occupation ||
                    'N/A'}
                </p>
                <p className="text-slate-200">
                  Education: {selectedProfile.user?.educationDetails?.[0]?.highestEducation || 'N/A'}
                </p>
              </div>
            </div>

            {selectedProfile.user?.personalDetail?.aboutYourself && (
              <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                <span className="font-semibold text-slate-400 text-xs uppercase block mb-1">
                  About Applicant (Checked for contact leaks / dowry)
                </span>
                <p className="text-xs text-slate-300 italic">
                  "{selectedProfile.user.personalDetail.aboutYourself}"
                </p>
              </div>
            )}

            <div className="flex justify-end space-x-2 pt-3 border-t border-slate-800">
              <button
                onClick={() => {
                  setActionReason('');
                  setCorrectionsModalOpen(true);
                }}
                className="px-3 py-1.5 bg-amber-700 hover:bg-amber-600 text-white rounded text-xs font-medium"
              >
                Request Corrections
              </button>
              <button
                onClick={() => {
                  setActionReason('');
                  setRejectModalOpen(true);
                }}
                className="px-3 py-1.5 bg-rose-700 hover:bg-rose-600 text-white rounded text-xs font-medium"
              >
                Reject Profile
              </button>
              <button
                onClick={() => handleApprove(selectedProfile.userId)}
                disabled={submitting}
                className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-semibold"
              >
                Approve & Publish
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-rose-800 rounded-xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-base font-bold text-rose-300">Reject Profile Submission</h3>
            <p className="text-xs text-slate-400">
              State the reason for rejecting this profile. The applicant will be notified.
            </p>
            <textarea
              value={actionReason}
              onChange={(e) => setActionReason(e.target.value)}
              placeholder="e.g. Inappropriate free text, duplicate information, or unverified facts..."
              rows={3}
              className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-rose-500"
            />
            <div className="flex justify-end space-x-2">
              <button
                onClick={() => setRejectModalOpen(false)}
                className="px-3 py-1.5 bg-slate-800 text-slate-300 rounded text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleReject}
                disabled={!actionReason.trim() || submitting}
                className="px-3 py-1.5 bg-rose-700 hover:bg-rose-600 disabled:opacity-50 text-white rounded text-xs font-semibold"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Corrections Modal */}
      {correctionsModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-amber-800 rounded-xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-base font-bold text-amber-300">Request Profile Corrections</h3>
            <p className="text-xs text-slate-400">
              Feedback will be sent to the applicant so they can fix their details. Profile status will return to DRAFT.
            </p>
            <textarea
              value={actionReason}
              onChange={(e) => setActionReason(e.target.value)}
              placeholder="e.g. Please clarify your occupation title or provide a clearer summary..."
              rows={3}
              className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-amber-500"
            />
            <div className="flex justify-end space-x-2">
              <button
                onClick={() => setCorrectionsModalOpen(false)}
                className="px-3 py-1.5 bg-slate-800 text-slate-300 rounded text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleRequestCorrections}
                disabled={!actionReason.trim() || submitting}
                className="px-3 py-1.5 bg-amber-700 hover:bg-amber-600 disabled:opacity-50 text-white rounded text-xs font-semibold"
              >
                Send Feedback
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
