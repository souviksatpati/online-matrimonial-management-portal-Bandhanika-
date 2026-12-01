import React, { useCallback, useEffect, useState } from 'react';
import { adminService } from '../../services/adminService.js';

export const AdminReportsPage: React.FC = () => {
  const [reports, setReports] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedReport, setSelectedReport] = useState<any | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [newStatus, setNewStatus] = useState('UNDER_REVIEW');
  const [adminNotes, setAdminNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadReports = useCallback(() => {
    setLoading(true);
    adminService
      .getReports(1, 25, statusFilter)
      .then((data) => {
        setReports(data.reports || []);
        setTotal(data.total || 0);
      })
      .catch((err) => setFeedbackMsg({ type: 'error', text: err.message }))
      .finally(() => setLoading(false));
  }, [statusFilter]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleOpenDetail = async (reportId: string) => {
    try {
      const rep = await adminService.getReportById(reportId);
      setSelectedReport(rep);
      setNewStatus(rep.status);
      setAdminNotes(rep.adminNotes || '');
      setModalOpen(true);
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message });
    }
  };

  const handleUpdateStatus = async () => {
    if (!selectedReport) return;
    setSubmitting(true);
    try {
      await adminService.updateReportStatus(
        selectedReport.id,
        newStatus,
        adminNotes || undefined
      );
      setFeedbackMsg({ type: 'success', text: `Report status updated to '${newStatus}' with honest logging.` });
      setModalOpen(false);
      loadReports();
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRunThresholds = async () => {
    try {
      const res = await fetch('/api/admin/reports/run-thresholds', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('bandhanika_admin_token') || ''}`,
        },
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Threshold run failed');
      setFeedbackMsg({
        type: 'success',
        text: `Thresholds evaluated (§10.4): ${data.data.profilesAutoHidden} hidden, ${data.data.threatsExpedited} expedited, ${data.data.blocksThrottled} flagged.`,
      });
      loadReports();
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'RECEIVED':
        return 'bg-blue-950 text-blue-300 border-blue-800';
      case 'UNDER_REVIEW':
        return 'bg-amber-950 text-amber-300 border-amber-800';
      case 'ACTION_TAKEN':
        return 'bg-emerald-950 text-emerald-300 border-emerald-800';
      case 'DISMISSED':
      case 'CLOSED':
        return 'bg-slate-800 text-slate-400 border-slate-700';
      default:
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Trust & Safety Reports Queue</h2>
          <p className="text-xs text-slate-400 mt-1">
            Review user-submitted reports (§10.3). Chat evidence is restricted only to reporter-attached messages.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-xs bg-slate-900 border border-slate-800 px-2.5 py-1.5 rounded-lg text-slate-300">
            {total} Total Reports
          </span>
          <button
            onClick={handleRunThresholds}
            className="px-3 py-1.5 bg-purple-900/60 hover:bg-purple-800 text-purple-200 rounded-lg text-xs font-semibold border border-purple-700 transition-colors flex items-center space-x-1.5"
          >
            <span>⚡</span>
            <span>Evaluate PRD 10.4 Thresholds</span>
          </button>
        </div>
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

      {/* Filters */}
      <div className="flex items-center space-x-2">
        {['', 'RECEIVED', 'UNDER_REVIEW', 'ACTION_TAKEN', 'CLOSED'].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1 rounded-lg text-xs font-medium border transition-colors ${
              statusFilter === st
                ? 'bg-rose-950 text-rose-300 border-rose-800 font-semibold'
                : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
            }`}
          >
            {st ? st.replace(/_/g, ' ') : 'All Reports'}
          </button>
        ))}
      </div>

      {/* Reports Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
        {loading ? (
          <div className="p-8 text-center text-slate-400">Loading reports queue...</div>
        ) : reports.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <span className="text-3xl block mb-2">🛡️</span>
            <p className="text-sm">No safety reports found for this filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-850/80 text-slate-400 uppercase tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Reported User</th>
                  <th className="py-3 px-4">Reporter</th>
                  <th className="py-3 px-4">Evidence</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {reports.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-850/50 transition-colors">
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-rose-300 uppercase tracking-wider text-[11px]">
                        {r.reason.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-200">{r.reportedUser?.fullName}</div>
                      <div className="text-[11px] font-mono text-slate-500">{r.reportedUser?.matrimonyId}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-slate-300">{r.reporter?.fullName}</div>
                      <div className="text-[11px] font-mono text-slate-500">{r.reporter?.matrimonyId}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">
                      {r.evidenceMessages?.length > 0 ? (
                        <span className="text-emerald-400 font-medium">
                          📎 {r.evidenceMessages.length} message snapshot(s)
                        </span>
                      ) : (
                        <span className="text-slate-500">None attached</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${getStatusBadge(r.status)}`}>
                        {r.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">
                      {new Date(r.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => handleOpenDetail(r.id)}
                        className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded font-medium border border-slate-700 transition-colors"
                      >
                        Inspect & Action
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Inspect & Action Modal */}
      {modalOpen && selectedReport && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex justify-between items-start border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white flex items-center space-x-2">
                  <span>Report #{selectedReport.id.substring(0, 8)}</span>
                  <span className="text-xs bg-rose-950 text-rose-300 px-2 py-0.5 rounded border border-rose-800">
                    {selectedReport.reason}
                  </span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Reported User: {selectedReport.reportedUser?.fullName} ({selectedReport.reportedUser?.matrimonyId})
                </p>
              </div>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white">
                ✕
              </button>
            </div>

            {selectedReport.description && (
              <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                <span className="text-[11px] font-semibold text-slate-400 uppercase block mb-1">
                  Reporter's Statement
                </span>
                <p className="text-xs text-slate-200 italic">"{selectedReport.description}"</p>
              </div>
            )}

            {/* Attached Evidence Messages Snapshot (PRD 9.5 & D3: Chat isolation) */}
            <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 uppercase block mb-2">
                User-Attached Chat Evidence (Snapshot)
              </span>
              {selectedReport.evidenceMessages && selectedReport.evidenceMessages.length > 0 ? (
                <div className="space-y-2">
                  {selectedReport.evidenceMessages.map((ev: any) => (
                    <div
                      key={ev.id}
                      className="p-2.5 rounded bg-slate-900 border border-slate-800 text-xs text-slate-200"
                    >
                      <div className="text-[10px] text-slate-500 mb-1">
                        Message ID: {ev.messageId} | {new Date(ev.createdAt).toLocaleString()}
                      </div>
                      <div className="font-mono bg-slate-950 p-2 rounded text-slate-300">
                        {ev.messageBody}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 italic">
                  No chat messages attached by the reporter. (Per D3 privacy rules, non-evidence chat messages remain strictly inaccessible to administrators).
                </p>
              )}
            </div>

            {/* Action Form */}
            <div className="space-y-3 pt-2 border-t border-slate-800">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">
                  Update Honest Status (§10.3)
                </label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="w-full p-2 bg-slate-950 border border-slate-700 rounded text-xs text-white focus:outline-none focus:border-rose-500"
                >
                  <option value="RECEIVED">RECEIVED (Acknowledged within 24h)</option>
                  <option value="UNDER_REVIEW">UNDER REVIEW (Investigation in progress)</option>
                  <option value="ACTION_TAKEN">ACTION TAKEN (Enforcement applied)</option>
                  <option value="CLOSED">CLOSED (Resolved)</option>
                  <option value="DISMISSED">DISMISSED (No violation found)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">
                  Internal Admin Notes (Kept strictly internal, never disclosed to reporter)
                </label>
                <textarea
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Record verification findings, co-reviewer reference, or reason..."
                  rows={2}
                  className="w-full p-2 bg-slate-950 border border-slate-700 rounded text-xs text-white focus:outline-none focus:border-rose-500"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  onClick={() => setModalOpen(false)}
                  className="px-3 py-1.5 bg-slate-800 text-slate-300 rounded text-xs"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdateStatus}
                  disabled={submitting}
                  className="px-4 py-1.5 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white rounded text-xs font-semibold"
                >
                  Save Status & Log Action
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
