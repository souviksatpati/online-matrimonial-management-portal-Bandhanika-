import React, { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService.js';
import { api } from '../../services/api.js';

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
  const [manualApprovalRequired, setManualApprovalRequired] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadProfiles = () => {
    setLoading(true);
    Promise.all([
      adminService.getPendingProfiles(1, 20),
      api.get('/admin/settings').then((r) => r.data?.data).catch(() => null),
    ])
      .then(([data, settings]) => {
        setProfiles(data.profiles || []);
        setTotal(data.total || 0);
        if (settings && typeof settings.requireManualProfileApproval === 'boolean') {
          setManualApprovalRequired(settings.requireManualProfileApproval);
        }
      })
      .catch((err) => {
        setFeedbackMsg({ type: 'error', text: err.message });
      })
      .finally(() => setLoading(false));
  };

  const handleToggleManualApproval = async () => {
    const nextVal = !manualApprovalRequired;
    try {
      await api.put('/admin/settings/requireManualProfileApproval', { value: nextVal });
      setManualApprovalRequired(nextVal);
      setFeedbackMsg({
        type: 'success',
        text: `Manual profile approval before going live is now ${nextVal ? 'ON' : 'OFF'}.`,
      });
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message || 'Could not update setting.' });
    }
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
          <h2 className="text-xl font-bold text-slate-900">Pending Profile Review Queue</h2>
          <p className="text-xs text-slate-500 mt-1">
            Review applicant profiles before publication (§4.5, D9). Admins cannot edit applicant content.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleToggleManualApproval}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
              manualApprovalRequired
                ? 'bg-amber-50 text-amber-800 border-amber-200'
                : 'bg-emerald-50 text-emerald-800 border-emerald-200'
            }`}
          >
            Manual Approval Before Live: {manualApprovalRequired ? 'ON' : 'OFF'}
          </button>
          <span className="text-xs bg-amber-50 text-amber-800 px-3 py-1.5 rounded-lg border border-amber-200 font-semibold">
            {total} Pending Approval
          </span>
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

      {/* Profiles Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-8 text-center text-slate-500">Loading pending profiles...</div>
        ) : profiles.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <span className="text-3xl block mb-2">🎉</span>
            <p className="text-sm">No profiles currently pending review!</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Applicant</th>
                  <th className="py-3 px-4">Matrimony ID</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Completeness</th>
                  <th className="py-3 px-4">Submitted</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {profiles.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">{p.user?.fullName}</div>
                      <div className="text-[11px] text-slate-500 capitalize">{p.user?.gender}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-700">{p.user?.matrimonyId}</td>
                    <td className="py-3.5 px-4">
                      <span className="bg-amber-50 text-amber-800 px-2 py-0.5 rounded text-[11px] font-medium border border-amber-200">
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center space-x-2">
                        <div className="w-16 bg-slate-200 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-emerald-500 h-1.5 rounded-full"
                            style={{ width: `${p.completenessPercent}%` }}
                          ></div>
                        </div>
                        <span className="text-slate-600">{p.completenessPercent}%</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">
                      {new Date(p.updatedAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2">
                      <button
                        onClick={() => handleInspect(p.userId)}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded font-medium border border-slate-300"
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
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4 shadow-xl">
            <div className="flex justify-between items-start border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{selectedProfile.user?.fullName}</h3>
                <p className="text-xs text-slate-500">
                  Matrimony ID: {selectedProfile.user?.matrimonyId} | Status: {selectedProfile.status}
                </p>
              </div>
              <button
                onClick={() => setDetailModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-lg"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1">
                <span className="font-semibold text-slate-500 uppercase">Personal</span>
                <p className="text-slate-800">
                  Religion: {selectedProfile.user?.personalDetail?.religion || 'N/A'} (
                  {selectedProfile.user?.personalDetail?.motherTongue || 'N/A'})
                </p>
                <p className="text-slate-800">
                  Marital: {selectedProfile.user?.personalDetail?.maritalStatus || 'N/A'}
                </p>
                <p className="text-slate-800">
                  Height: {selectedProfile.user?.personalDetail?.heightFtIn || 'N/A'}
                </p>
              </div>
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1">
                <span className="font-semibold text-slate-500 uppercase">Career & Education</span>
                <p className="text-slate-800">
                  Occupation:{' '}
                  {selectedProfile.user?.careerDetails?.[0]?.designation ||
                    selectedProfile.user?.careerDetails?.[0]?.occupation ||
                    'N/A'}
                </p>
                <p className="text-slate-800">
                  Education: {selectedProfile.user?.educationDetails?.[0]?.highestEducation || 'N/A'}
                </p>
              </div>
            </div>

            {selectedProfile.user?.personalDetail?.aboutYourself && (
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                <span className="font-semibold text-slate-500 text-xs uppercase block mb-1">
                  About Applicant (Checked for contact leaks / dowry)
                </span>
                <p className="text-xs text-slate-700 italic">
                  "{selectedProfile.user.personalDetail.aboutYourself}"
                </p>
              </div>
            )}

            <div className="flex justify-end space-x-2 pt-3 border-t border-slate-200">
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
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-rose-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-rose-700">Reject Profile Submission</h3>
            <p className="text-xs text-slate-500">
              State the reason for rejecting this profile. The applicant will be notified.
            </p>
            <textarea
              value={actionReason}
              onChange={(e) => setActionReason(e.target.value)}
              placeholder="e.g. Inappropriate free text, duplicate information, or unverified facts..."
              rows={3}
              className="w-full p-2.5 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-rose-500"
            />
            <div className="flex justify-end space-x-2">
              <button
                onClick={() => setRejectModalOpen(false)}
                className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded text-xs"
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
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-amber-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-amber-700">Request Profile Corrections</h3>
            <p className="text-xs text-slate-500">
              Feedback will be sent to the applicant so they can fix their details. Profile status will return to DRAFT.
            </p>
            <textarea
              value={actionReason}
              onChange={(e) => setActionReason(e.target.value)}
              placeholder="e.g. Please clarify your occupation title or provide a clearer summary..."
              rows={3}
              className="w-full p-2.5 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-amber-500"
            />
            <div className="flex justify-end space-x-2">
              <button
                onClick={() => setCorrectionsModalOpen(false)}
                className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded text-xs"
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
